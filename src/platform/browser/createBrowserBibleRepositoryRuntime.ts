import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { VerseRequest } from "../../core/repository/VerseRequest.js";
import type { VerseResolution } from "../../core/repository/VerseResolution.js";
import type { BibleWork } from "../../core/scripture/BibleWork.js";
import type { Book } from "../../core/scripture/Book.js";
import type { Chapter } from "../../core/scripture/Chapter.js";
import type { Verse } from "../../core/scripture/Verse.js";
import { AloudBiblesReader } from "../../core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../core/legacy/LegacyContentVerifier.js";
import { TextDecoderLegacyTextDecoder } from "../encoding/TextDecoderLegacyTextDecoder.js";
import { AloudBiblesRepository } from "../aloudbibles/AloudBiblesRepository.js";
import {
  BibleLibraryReadError, SqliteAloudBiblesRepositorySource,
} from "../aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import {
  BrowserDirectoryRawByteFileReader, BrowserLibraryRawByteFileReader,
} from "./BrowserDirectoryRawByteFileReader.js";
import type { BrowserDirectoryHandle } from "./BrowserDirectoryRawByteFileReader.js";
import type { ScriptureSearchSnapshot } from "../../core/search/ScriptureSearchSnapshot.js";

export type BrowserBibleRepositoryRuntimeOptions = {
  readonly directoryHandle: BrowserDirectoryHandle;
  readonly databaseFileName: string;
  readonly manifestFileName: string;
  readonly kind?: "legacy";
} | {
  readonly directoryHandle: BrowserDirectoryHandle;
  readonly kind: "library";
};

export interface BrowserBibleRepositoryRuntime {
  readonly repository: BibleRepository;
  getSearchSnapshot(workCode: string): Promise<ScriptureSearchSnapshot | null>;
  getScriptureSearchSnapshot(workCode: string): Promise<ScriptureSearchSnapshot | null>;
  verify(): Promise<void>;
  dispose(): Promise<void>;
}

class RuntimeRepository implements BibleRepository {
  constructor(private readonly delegate: BibleRepository, private readonly isDisposed: () => boolean) {}

  private async read<T>(operation: () => Promise<T>): Promise<T> {
    if (this.isDisposed()) throw new Error("The Bible directory runtime has been disposed.");
    const result = await operation();
    if (this.isDisposed()) throw new Error("The Bible directory runtime has been disposed.");
    return result;
  }

  getWorks(): Promise<readonly BibleWork[]> { return this.read(() => this.delegate.getWorks()); }
  getWork(code: string): Promise<BibleWork | null> { return this.read(() => this.delegate.getWork(code)); }
  getBooks(code: string): Promise<readonly Book[]> { return this.read(() => this.delegate.getBooks(code)); }
  getBook(code: string, book: number): Promise<Book | null> {
    return this.read(() => this.delegate.getBook(code, book));
  }
  getChapter(code: string, book: number, chapter: number): Promise<Chapter | null> {
    return this.read(() => this.delegate.getChapter(code, book, chapter));
  }
  getChapterByAbsoluteNumber(code: string, absolute: number): Promise<Chapter | null> {
    return this.read(() => this.delegate.getChapterByAbsoluteNumber(code, absolute));
  }
  getVerses(code: string, book: number, chapter: number): Promise<readonly Verse[]> {
    return this.read(() => this.delegate.getVerses(code, book, chapter));
  }
  getVerse(code: string, book: number, chapter: number, verse: number): Promise<Verse | null> {
    return this.read(() => this.delegate.getVerse(code, book, chapter, verse));
  }
  resolveVerse(request: VerseRequest): Promise<VerseResolution> {
    return this.read(() => this.delegate.resolveVerse(request));
  }
}

export function createBrowserBibleRepositoryRuntime(
  options: BrowserBibleRepositoryRuntimeOptions,
): BrowserBibleRepositoryRuntime {
  const library = options.kind === "library";
  const source = new SqliteAloudBiblesRepositorySource(
    library
      ? new BrowserLibraryRawByteFileReader(options.directoryHandle)
      : new BrowserDirectoryRawByteFileReader(options.directoryHandle),
    {
      databaseFileName: library ? "bibles.sqlite" : options.databaseFileName,
      manifestFileName: library ? "bibles.manifest.json" : options.manifestFileName,
      library,
    },
  );
  const reader = new AloudBiblesReader(
    new DefaultLegacyContentVerifier(new WebCryptoSha256Provider()),
    new TextDecoderLegacyTextDecoder(),
  );
  const repository = new AloudBiblesRepository(source, reader);
  let disposed = false;
  const guarded = new RuntimeRepository(repository, () => disposed);

  return {
    repository: guarded,
    async getSearchSnapshot(workCode: string) {
      if (disposed) throw new Error("The Bible directory runtime has been disposed.");
      const snapshot = await repository.getSearchSnapshot(workCode);
      if (disposed) throw new Error("The Bible directory runtime has been disposed.");
      return snapshot;
    },
    async getScriptureSearchSnapshot(workCode: string) {
      if (disposed) throw new Error("The Bible directory runtime has been disposed.");
      const snapshot = await repository.getScriptureSearchSnapshot(workCode);
      if (disposed) throw new Error("The Bible directory runtime has been disposed.");
      return snapshot;
    },
    async verify() {
      if (disposed) throw new Error("The Bible directory runtime has been disposed.");
      if (library) {
        let locked = false;
        try {
          await options.directoryHandle.getFileHandle(".brm-bible-library.lock");
          locked = true;
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "NotFoundError")) {
            throw new Error("Could not read the Bible library directory; read permission may be unavailable.", {
              cause: error,
            });
          }
        }
        if (locked) throw new Error("The Bible library is locked for mutation; open it after library maintenance completes.");
      }
      let works;
      try {
        works = await guarded.getWorks();
      } catch (error) {
        if (disposed) throw new Error("The Bible directory runtime has been disposed.", { cause: error });
        if (library) {
          let reason: unknown = error;
          while (reason instanceof Error) {
            if (reason instanceof BibleLibraryReadError) throw reason;
            reason = reason.cause;
          }
          throw new Error("Could not open or validate the Bible library SQLite database.", { cause: error });
        }
        throw error;
      }
      const failures = await repository.getWorkFailures();
      if (disposed) throw new Error("The Bible directory runtime has been disposed.");
      if (library && failures.length) {
        const failure = failures[0];
        if (failure.readerFailure?.status === "content-verification-failed") {
          throw new Error("Installed Bible source identity mismatch.");
        }
        throw new Error(`The Bible library contains an invalid installed Work: ${failure.reason}`);
      }
      if (works.length === 0) {
        throw new Error("The selected directory contains no Bible Work that passed integrity and Reader validation.");
      }
    },
    dispose() {
      disposed = true;
      return source.dispose();
    },
  };
}
