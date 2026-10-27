import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import { AloudBiblesReader } from "../../core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../core/legacy/LegacyContentVerifier.js";
import { TextDecoderLegacyTextDecoder } from "../encoding/TextDecoderLegacyTextDecoder.js";
import { AloudBiblesRepository } from "../aloudbibles/AloudBiblesRepository.js";
import { SqliteAloudBiblesRepositorySource } from "../aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import { BrowserDirectoryRawByteFileReader } from "./BrowserDirectoryRawByteFileReader.js";
import type { BrowserDirectoryHandle } from "./BrowserDirectoryRawByteFileReader.js";

export interface BrowserBibleRepositoryRuntimeOptions {
  readonly directoryHandle: BrowserDirectoryHandle;
  readonly databaseFileName: string;
  readonly manifestFileName: string;
}

export interface BrowserBibleRepositoryRuntime {
  readonly repository: BibleRepository;
  dispose(): Promise<void>;
}

export function createBrowserBibleRepositoryRuntime(
  options: BrowserBibleRepositoryRuntimeOptions,
): BrowserBibleRepositoryRuntime {
  const source = new SqliteAloudBiblesRepositorySource(
    new BrowserDirectoryRawByteFileReader(options.directoryHandle),
    {
      databaseFileName: options.databaseFileName,
      manifestFileName: options.manifestFileName,
    },
  );
  const reader = new AloudBiblesReader(
    new DefaultLegacyContentVerifier(new WebCryptoSha256Provider()),
    new TextDecoderLegacyTextDecoder(),
  );
  const repository = new AloudBiblesRepository(source, reader);

  return {
    repository,
    dispose: () => source.dispose(),
  };
}
