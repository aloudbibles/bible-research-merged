import { IDBFactory } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBrowserBibleRepositoryRuntime } from "../../../src/platform/browser/createBrowserBibleRepositoryRuntime.js";
import {
  IndexedDbBibleDirectoryStore,
  type BibleDirectoryStore,
  type RememberedBibleDirectory,
} from "../../../src/platform/browser/RememberedBibleDirectoryStore.js";
import {
  openAndRememberBibleDirectory,
  reopenRememberedBibleDirectory,
  restoreRememberedBibleDirectory,
} from "../../../src/platform/browser/rememberedBibleDirectory.js";
import type { BrowserDirectoryHandle } from "../../../src/platform/browser/BrowserDirectoryRawByteFileReader.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";
import { createPhysicalFixture } from "../aloudbibles/physicalFixture.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

function createHandle(
  permission: PermissionState = "granted",
  requestedPermission: PermissionState = permission,
): BrowserDirectoryHandle {
  return {
    getFileHandle: vi.fn(),
    queryPermission: vi.fn(async () => permission),
    requestPermission: vi.fn(async () => requestedPermission),
  };
}

function createDirectory(
  handle: BrowserDirectoryHandle = createHandle(),
): RememberedBibleDirectory {
  return {
    handle,
    databaseFileName: "CUVS.db",
    manifestFileName: "CUVS.manifest.json",
  };
}

class InMemoryDirectoryStore implements BibleDirectoryStore {
  constructor(private directory: RememberedBibleDirectory | null = null) {}

  async get(): Promise<RememberedBibleDirectory | null> {
    return this.directory;
  }

  async set(directory: RememberedBibleDirectory): Promise<void> {
    this.directory = directory;
  }

  async clear(): Promise<void> {
    this.directory = null;
  }
}

describe("remembered Bible directory startup", () => {
  it("shows the choose-directory state on first run", async () => {
    await expect(
      restoreRememberedBibleDirectory(new InMemoryDirectoryStore(), vi.fn()),
    ).resolves.toEqual({ kind: "choose-directory" });
  });

  it("stores a successfully opened handle and restores it after reload", async () => {
    const factory = new IDBFactory();
    vi.stubGlobal("structuredClone", (value: unknown) => value);
    const store = new IndexedDbBibleDirectoryStore(factory);
    const directory = createDirectory();
    const events: string[] = [];
    const set = vi.spyOn(store, "set").mockImplementation(async (value) => {
      events.push("stored");
      await new IndexedDbBibleDirectoryStore(factory).set(value);
    });
    const open = vi.fn(async () => {
      events.push("repository verified");
      return { dispose: vi.fn(async () => {}) };
    });

    await openAndRememberBibleDirectory(store, directory, open);

    const reloadedStore = new IndexedDbBibleDirectoryStore(factory);
    await expect(reloadedStore.get()).resolves.toEqual(directory);
    expect(events).toEqual(["repository verified", "stored"]);
    expect(set).toHaveBeenCalledOnce();
  });

  it("automatically opens a remembered directory with granted read permission", async () => {
    const directory = createDirectory();
    const open = vi.fn(async () => {});

    await expect(
      restoreRememberedBibleDirectory(
        new InMemoryDirectoryStore(directory),
        open,
      ),
    ).resolves.toEqual({ kind: "opened" });
    expect(directory.handle.queryPermission).toHaveBeenCalledWith({
      mode: "read",
    });
    expect(open).toHaveBeenCalledWith(directory);
  });

  it("requires a user action when remembered-directory permission is not granted", async () => {
    const directory = createDirectory(createHandle("prompt"));
    const open = vi.fn(async () => {});

    await expect(
      restoreRememberedBibleDirectory(
        new InMemoryDirectoryStore(directory),
        open,
      ),
    ).resolves.toEqual({ kind: "permission-required", directory });
    expect(directory.handle.requestPermission).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it("requests permission only during the explicit reopen action", async () => {
    const directory = createDirectory(createHandle("prompt", "granted"));
    const open = vi.fn(async () => {});

    await reopenRememberedBibleDirectory(directory, open);

    expect(directory.handle.requestPermission).toHaveBeenCalledWith({
      mode: "read",
    });
    expect(open).toHaveBeenCalledWith(directory);
  });

  it("shows recovery when the remembered directory is missing", async () => {
    const directory = createDirectory({
      ...createHandle(),
      queryPermission: vi.fn(async () => {
        throw new DOMException("Directory is unavailable.", "NotFoundError");
      }),
    });
    const result = await restoreRememberedBibleDirectory(
      new InMemoryDirectoryStore(directory),
      vi.fn(async () => {}),
    );

    expect(result).toMatchObject({
      kind: "recovery",
      directory,
      error: "Directory is unavailable.",
    });
  });

  it("shows recovery when a remembered package cannot be opened", async () => {
    const directory = createDirectory();
    const result = await restoreRememberedBibleDirectory(
      new InMemoryDirectoryStore(directory),
      vi.fn(async () => {
        throw new Error("Manifest verification failed.");
      }),
    );

    expect(result).toMatchObject({
      kind: "recovery",
      directory,
      error: "Manifest verification failed.",
    });
  });

  it("does not replace the previous handle when a newly selected package fails", async () => {
    const previousDirectory = createDirectory();
    const store = new InMemoryDirectoryStore(previousDirectory);
    const nextDirectory = createDirectory();
    const dispose = vi.fn(async () => {});

    await expect(
      openAndRememberBibleDirectory(store, nextDirectory, async () => {
        throw new Error("SHA-256 mismatch.");
      }),
    ).rejects.toThrow("SHA-256 mismatch.");

    expect(await store.get()).toBe(previousDirectory);
    expect(dispose).not.toHaveBeenCalled();
  });

  it("forgets the remembered directory", async () => {
    const factory = new IDBFactory();
    vi.stubGlobal("structuredClone", (value: unknown) => value);
    const store = new IndexedDbBibleDirectoryStore(factory);
    await store.set(createDirectory());

    await store.clear();

    await expect(store.get()).resolves.toBeNull();
  });

  it("reverifies SHA-256 whenever a remembered Repository is reopened", async () => {
    const fixture = await createPhysicalFixture();
    const digest = vi.spyOn(WebCryptoSha256Provider.prototype, "digest");
    const directoryHandle: BrowserDirectoryHandle = {
      getFileHandle: async (name) => ({
        getFile: async () => new Blob([await fixture.files.readBytes(name)]),
      }),
      queryPermission: async () => "granted",
      requestPermission: async () => "granted",
    };
    const directory = {
      handle: directoryHandle,
      databaseFileName: fixture.databaseFileName,
      manifestFileName: fixture.manifestFileName,
    };
    const store = new InMemoryDirectoryStore(directory);
    const openRemembered = async () => {
      const runtime = createBrowserBibleRepositoryRuntime({
        directoryHandle: directory.handle,
        databaseFileName: directory.databaseFileName,
        manifestFileName: directory.manifestFileName,
      });
      try {
        const works = await runtime.repository.getWorks();
        if (works.length === 0) {
          throw new Error("No Work passed Repository verification.");
        }
      } catch (error) {
        await runtime.dispose();
        throw error;
      }
      await runtime.dispose();
    };

    try {
      await expect(
        restoreRememberedBibleDirectory(store, openRemembered),
      ).resolves.toEqual({ kind: "opened" });
      expect(digest).toHaveBeenCalledTimes(1);

      await fixture.mutateContentByte(0, "X".charCodeAt(0));
      const result = await restoreRememberedBibleDirectory(
        store,
        openRemembered,
      );
      expect(result.kind).toBe("recovery");
      expect(digest).toHaveBeenCalledTimes(2);
    } finally {
      digest.mockRestore();
      await fixture.dispose();
    }
  });
});
