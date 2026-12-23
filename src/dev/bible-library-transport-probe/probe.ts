// Standalone development-only experiment; never import this module from production.
const markerName = ".brm-browser-transport-probe.json";
const marker = JSON.stringify({ format: "BRM_BROWSER_TRANSPORT_PROBE", version: 1 });
const lockName = ".probe-lock";
const encoder = new TextEncoder();
const s0 = encoder.encode("S0");
const s1 = new Uint8Array([0, 255, 13, 10, 128, 1]);
const sx = encoder.encode("SX");
const expectedEntries = new Set([
  markerName, lockName, "basic", "concurrency.bin", "target.bin", "target.bin.tmp",
  "staging", "sources", "trash", "operation.json", "candidate.sqlite",
  "sibling-a.bin", "sibling-b.bin",
]);

type Writable = {
  write(data: Uint8Array): Promise<void>;
  close(): Promise<void>;
  abort(): Promise<void>;
};
type FileHandle = FileSystemFileHandle & {
  createWritable(options?: { mode?: "exclusive" | "siloed" }): Promise<Writable>;
  move?: (...args: unknown[]) => Promise<void>;
};
type Directory = FileSystemDirectoryHandle & {
  entries(): AsyncIterableIterator<[string, FileSystemHandle]>;
  move?: (...args: unknown[]) => Promise<void>;
  queryPermission(descriptor: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission(descriptor: { mode: "readwrite" }): Promise<PermissionState>;
};
type PickerWindow = Window & {
  showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<Directory>;
};
type Status = "SUPPORTED" | "SUPPORTED_WITH_LIMITATIONS" | "NOT_PROVEN" |
  "UNAVAILABLE" | "UNSUPPORTED_IN_TESTED_ENVIRONMENT";
type Result = {
  id: string;
  requirement: string;
  status: Status;
  observed: string;
  sufficient: boolean;
  gesture: boolean;
  residue: string[];
  cleanup: string;
};

const output = document.querySelector<HTMLPreElement>("#output")!;
const select = document.querySelector<HTMLButtonElement>("#select")!;
const run = document.querySelector<HTMLButtonElement>("#run")!;
const inventoryButton = document.querySelector<HTMLButtonElement>("#inventory")!;
const cleanupButton = document.querySelector<HTMLButtonElement>("#cleanup")!;
let root: Directory | null = null;
const results: Result[] = [];

function show(message: unknown): void {
  output.textContent = typeof message === "string" ? message : JSON.stringify(message, null, 2);
}
function same(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}
function errorText(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}
async function names(dir: Directory): Promise<string[]> {
  const found: string[] = [];
  for await (const [name] of dir.entries()) found.push(name);
  return found.sort();
}
async function read(dir: Directory, name: string): Promise<Uint8Array> {
  const file = await (await dir.getFileHandle(name)).getFile();
  return new Uint8Array(await file.arrayBuffer());
}
async function write(dir: Directory, name: string, bytes: Uint8Array): Promise<void> {
  const stream = await (await dir.getFileHandle(name, { create: true }) as FileHandle).createWritable();
  await stream.write(new Uint8Array(bytes));
  await stream.close();
}
async function optional(dir: Directory, name: string): Promise<Uint8Array | null> {
  try { return await read(dir, name); }
  catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError") return null;
    throw error;
  }
}
async function owned(dir: Directory): Promise<boolean> {
  const bytes = await optional(dir, markerName);
  return bytes !== null && new TextDecoder("utf-8", { fatal: true }).decode(bytes) === marker;
}
async function inventory(dir: Directory): Promise<Record<string, unknown>> {
  const entries = await names(dir);
  const stage = entries.includes("staging") ? await dir.getDirectoryHandle("staging") as Directory : null;
  return {
    marker: await owned(dir),
    entries,
    lock: await optional(dir, lockName) !== null,
    journalBytes: Array.from(await optional(dir, "operation.json") ?? []),
    stagedWork: stage ? await names(stage) : [],
    published: entries.includes("sources"),
    candidateDatabaseBytes: Array.from(await optional(dir, "candidate.sqlite") ?? []),
    targetBytes: Array.from(await optional(dir, "target.bin") ?? []),
    trash: entries.includes("trash"),
  };
}
function record(id: string, requirement: string, status: Status, observed: string, sufficient = false,
  gesture = false, residue: string[] = [], cleanup = "pending"): void {
  results.push({ id, requirement, status, observed, sufficient, gesture, residue, cleanup });
  show({ browser: navigator.userAgent, platform: navigator.platform, results });
}
async function saveHandle(handle: Directory): Promise<void> {
  const request = indexedDB.open("brm-disposable-transport-probe", 2);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains("handle")) request.result.createObjectStore("handle");
  };
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("handle", "readwrite");
      tx.objectStore("handle").put(handle, "selected");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}
async function restoreHandle(): Promise<Directory | null> {
  const request = indexedDB.open("brm-disposable-transport-probe", 2);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains("handle")) request.result.createObjectStore("handle");
  };
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<Directory | null>((resolve, reject) => {
      const tx = db.transaction("handle", "readonly");
      const value = tx.objectStore("handle").get("selected");
      value.onsuccess = () => resolve(value.result ?? null);
      value.onerror = () => reject(value.error);
    });
  } finally { db.close(); }
}
function enable(): void {
  run.disabled = false;
  inventoryButton.disabled = false;
  cleanupButton.disabled = false;
}

select.onclick = async () => {
  try {
    const picker = (window as PickerWindow).showDirectoryPicker;
    if (typeof picker !== "function") {
      show("UNSUPPORTED API: showDirectoryPicker is unavailable."); return;
    }
    const handle = await picker.call(window, { mode: "readwrite" });
    const permission = await handle.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      const requested = await handle.requestPermission({ mode: "readwrite" });
      if (requested !== "granted") { show(`WRITE_PERMISSION_DENIED: ${requested}`); return; }
    }
    const entries = await names(handle);
    if (entries.length && !(entries.includes(markerName) && await owned(handle) &&
      entries.every((entry) => expectedEntries.has(entry)))) {
      show("DIRECTORY_REJECTED: not empty or not the exact marked disposable probe directory."); return;
    }
    if (!entries.length) await write(handle, markerName, encoder.encode(marker));
    if (!await owned(handle)) throw new Error("Probe marker could not be verified.");
    root = handle;
    await saveHandle(handle);
    enable();
    show({ permission: "granted", marker: true, entries: await names(handle), browser: navigator.userAgent });
  } catch (error) { show(errorText(error)); }
};

inventoryButton.onclick = async () => {
  try {
    const dir = root ?? await restoreHandle();
    if (!dir) { show("HANDLE_UNAVAILABLE_AFTER_RELOAD"); return; }
    const permission = await dir.queryPermission({ mode: "readwrite" });
    if (permission !== "granted") { show(`PERMISSION_LOST_AFTER_RELOAD: ${permission}`); return; }
    if (!await owned(dir)) { show("MARKER_MISSING: inventory only; mutation disabled."); return; }
    root = dir; enable(); show(await inventory(dir));
  } catch (error) { show(`INVENTORY_ERROR: ${errorText(error)}`); }
};

run.onclick = async () => {
  const dir = root;
  if (!dir || !await owned(dir)) { show("No verified disposable directory."); return; }
  results.length = 0;
  const execute = async (id: string, requirement: string, fn: () => Promise<string>, sufficient = false) => {
    try { record(id, requirement, "SUPPORTED", await fn(), sufficient, false, await names(dir)); }
    catch (error) { record(id, requirement, "UNSUPPORTED_IN_TESTED_ENVIRONMENT", errorText(error), false, false, await names(dir)); }
  };
  await execute("A1-A8", "Exact file/directory create, bytes, list, type and targeted removal", async () => {
    const basic = await dir.getDirectoryHandle("basic", { create: true }) as Directory;
    await write(basic, "sample.bin", s1);
    if (!same(await read(basic, "sample.bin"), s1)) throw new Error("Byte mismatch.");
    const entries = await names(basic);
    const file = await basic.getFileHandle("sample.bin");
    if (file.kind !== "file" || basic.kind !== "directory") throw new Error("Type mismatch.");
    await basic.removeEntry("sample.bin");
    await dir.removeEntry("basic", { recursive: true });
    return `Exact bytes and types; listed ${entries.join(",")}; removed marked test tree.`;
  }, true);
  await execute("B1-B5", "Atomic exclusive creation of one absent lock", async () => {
    let both = 0;
    for (let i = 0; i < 20; i++) {
      try { await dir.removeEntry(lockName); } catch (error) {
        if (!(error instanceof DOMException && error.name === "NotFoundError")) throw error;
      }
      const contenders = await Promise.allSettled([
        dir.getFileHandle(lockName, { create: true }),
        dir.getFileHandle(lockName, { create: true }),
      ]);
      if (contenders.filter((result) => result.status === "fulfilled").length === 2) both++;
    }
    return `${both}/20 absent-file races let both contenders open the lock; existing lock also opens with create:true.`;
  });
  const exclusive = results.at(-1)!;
  if (exclusive.status === "SUPPORTED") {
    exclusive.status = exclusive.observed.startsWith("20/20")
      ? "UNSUPPORTED_IN_TESTED_ENVIRONMENT" : "NOT_PROVEN";
    exclusive.sufficient = false;
  }
  await execute("C1-C4", "Concurrent writers and exclusive stream mode", async () => {
    const file = await dir.getFileHandle("concurrency.bin", { create: true }) as FileHandle;
    const first = await file.createWritable({ mode: "exclusive" });
    let second: Writable | null = null;
    let attempt = "rejected";
    try { second = await file.createWritable({ mode: "exclusive" }); attempt = "opened"; }
    catch (error) { attempt = errorText(error); }
    await first.write(s0); await first.close();
    if (second) { await second.write(sx); await second.close(); }
    return `Second stream: ${attempt}; surviving bytes: ${Array.from(await read(dir, "concurrency.bin"))}. This is not exclusive creation.`;
  });
  await execute("D1-D8", "Verified sibling and checked atomic replacement", async () => {
    await write(dir, "target.bin", s0);
    await write(dir, "target.bin.tmp", s1);
    if (!same(await read(dir, "target.bin.tmp"), s1)) throw new Error("Temporary verification failed.");
    const old = await read(dir, "target.bin");
    await write(dir, "target.bin", sx);
    const changeDetected = !same(await read(dir, "target.bin"), old);
    const changedTarget = await read(dir, "target.bin");
    const temporary = await dir.getFileHandle("target.bin.tmp") as FileHandle;
    let replace = "unavailable";
    if (temporary.move) {
      try {
        await temporary.move("target.bin");
        replace = `move returned; target=${Array.from(await read(dir, "target.bin"))}, temporary=${await optional(dir, "target.bin.tmp") === null ? "absent" : "present"}`;
      } catch (error) { replace = errorText(error); }
    }
    await write(dir, "target.bin.tmp", s1);
    const incomplete = await (await dir.getFileHandle("target.bin.tmp") as FileHandle).createWritable();
    await incomplete.write(new Uint8Array(sx));
    const beforeClose = await read(dir, "target.bin.tmp");
    await incomplete.abort();
    const afterAbort = await read(dir, "target.bin.tmp");
    return `Predecessor mismatch detected: ${changeDetected} (target=${Array.from(changedTarget)}). Existing-target move: ${replace}. Pre-close temp=${Array.from(beforeClose)}, post-abort=${Array.from(afterAbort)}. Comparison and move are not one atomic checked operation; no fsync proof.`;
  });
  if (results.at(-1)!.status === "SUPPORTED") results.at(-1)!.status = "NOT_PROVEN";
  await execute("E1-E6", "Same-root file and source/trash directory move", async () => {
    const staging = await dir.getDirectoryHandle("staging", { create: true }) as Directory;
    const source = await dir.getDirectoryHandle("sources", { create: true }) as Directory;
    await dir.getDirectoryHandle("trash", { create: true });
    const work = await staging.getDirectoryHandle("PROBE", { create: true }) as Directory;
    await write(work, "PROBE.txt", s1);
    await write(dir, "sibling-a.bin", s1);
    const file = await dir.getFileHandle("sibling-a.bin") as FileHandle;
    let fileMove = "unavailable";
    if (file.move) {
      try {
        await file.move("sibling-b.bin");
        fileMove = `returned; source absent=${await optional(dir, "sibling-a.bin") === null}; destination bytes match=${same(await read(dir, "sibling-b.bin"), s1)}`;
      } catch (error) { fileMove = errorText(error); }
    }
    return `Sibling file move: ${fileMove}; directory.move: ${typeof work.move}; staged/source entries: ${JSON.stringify([await names(staging), await names(source)])}. No copy-delete substituted.`;
  });
  if (results.at(-1)!.status === "SUPPORTED") {
    results.at(-1)!.status = results.at(-1)!.observed.includes("directory.move: undefined")
      ? "UNSUPPORTED_IN_TESTED_ENVIRONMENT" : "NOT_PROVEN";
  }
  await execute("F1-F3", "Durable journal/residue visible to fresh instance", async () => {
    await write(dir, "candidate.sqlite", s1);
    const observations: Record<string, unknown>[] = [];
    for (const phase of ["STAGED", "SOURCE_PUBLISHED", "DATABASE_COMMITTED"]) {
      await write(dir, "operation.json", encoder.encode(JSON.stringify({ phase })));
      const restored = await restoreHandle();
      if (!restored || !await owned(restored)) throw new Error("Fresh directory handle unavailable.");
      observations.push({ phase, ...await inventory(restored) });
    }
    return JSON.stringify(observations);
  }, true);
  record("G1-G6", "Multi-context lock with independent selected-handle holders", "NOT_PROVEN",
    "Second page must restore the handle and independently inspect the same directory; no in-memory mutex is evidence.");
  record("H1-H4", "External concurrent changes and revoked permissions", "NOT_PROVEN",
    "Byte change before publication was detected in D; external OS changes and permission revocation require separate manual actions.");
  show({ browser: navigator.userAgent, platform: navigator.platform, results,
    decision: "NO-GO: atomic exclusive creation and checked publication not demonstrated" });
};

cleanupButton.onclick = async () => {
  try {
    const dir = root;
    if (!dir || !await owned(dir)) { show("MARKER_REQUIRED: cleanup refused."); return; }
    const entries = await names(dir);
    if (entries.some((entry) => !expectedEntries.has(entry))) {
      show(`UNKNOWN_ENTRY: cleanup refused: ${entries.filter((entry) => !expectedEntries.has(entry))}`); return;
    }
    for (const entry of entries.filter((entry) => entry !== markerName)) {
      await dir.removeEntry(entry, { recursive: true });
    }
    for (const result of results) result.cleanup = "all probe residue removed; ownership marker retained";
    show({ cleanup: "Probe residue removed; ownership marker retained", remaining: await names(dir), results });
  } catch (error) { show(`CLEANUP_ERROR: ${errorText(error)}`); }
};

void restoreHandle().then(async (handle) => {
  if (handle && await handle.queryPermission({ mode: "readwrite" }) === "granted" && await owned(handle)) {
    root = handle; enable(); show({ restored: true, inventory: await inventory(handle), browser: navigator.userAgent });
  } else show("Select an empty disposable directory; existing handle unavailable or write permission not granted.");
}).catch((error: unknown) => show(`RESTORE_ERROR: ${errorText(error)}`));
