#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const parseArguments = (argv) => {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--source' || argument === '--target') {
      if (result[argument.slice(2)] !== undefined) return null;
      result[argument.slice(2)] = argv[index + 1];
      index += 1;
    } else {
      return null;
    }
  }
  return result;
};

const sha256File = async (filePath) => {
  const handle = await fs.open(filePath, 'r');
  try {
    const hash = crypto.createHash('sha256');
    for await (const chunk of handle.createReadStream()) {
      hash.update(chunk);
    }
    return hash.digest('hex');
  } finally {
    await handle.close();
  }
};

const isSafeRelativePath = (relativePath) =>
  typeof relativePath === 'string'
  && relativePath.length > 0
  && !relativePath.startsWith('/')
  && !relativePath.includes('\\')
  && !/[%\u0000]/.test(relativePath)
  && !relativePath.split('/').some((part) =>
    part === '' || part === '.' || part === '..');

const isExcludedRelativePath = (relativePath) => {
  const lower = relativePath.toLowerCase();
  return lower.startsWith('jnd/')
    || lower.includes('/jnd/')
    || lower.endsWith('brm-fingerprint-cuvs.sqlite')
    || lower.endsWith('.sqlite-wal')
    || lower.endsWith('.sqlite-shm')
    || lower.endsWith('.bak');
};

const allowedMimeExtension = (relativePath) => {
  if (relativePath.endsWith('.html')) return 'text/html';
  if (relativePath.endsWith('.js')) return 'text/javascript';
  if (relativePath.endsWith('.css')) return 'text/css';
  if (relativePath.endsWith('.json')) return 'application/json';
  if (relativePath.endsWith('.wasm')) return 'application/wasm';
  if (relativePath.endsWith('.sqlite') || relativePath.endsWith('.db')) return 'application/octet-stream';
  if (relativePath.endsWith('.txt')) return 'text/plain';
  return null;
};

const fail = (reason) => {
  process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL ${reason}\n`);
  process.exit(1);
};

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..', '..');
const args = parseArguments(process.argv.slice(2));
if (args === null) fail('USAGE');
if (!args.source || !args.target) fail('USAGE_SOURCE_TARGET');

const sourcePath = path.resolve(args.source);
const targetPath = path.resolve(args.target);
const authorizedTarget = path.join(repositoryRoot, 'macos', 'BibleResearch', 'Resources', 'web');
const manifestPath = path.join(repositoryRoot, 'docs', 'architecture', 'BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json');

let manifest;
try {
  manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
} catch {
  fail('TRUSTED_MANIFEST_READ');
}

if (
  manifest?.schemaVersion !== 1
  || manifest?.candidateId !== 'BRM-MACOS-M2B0-WEB-ASSET-CANDIDATE-V1'
  || manifest?.sourceConfidence !== 'SOURCE_PARTIAL'
  || manifest?.sourceGitHead !== null
  || manifest?.totalFiles !== 29
  || manifest?.totalBytes !== 200788894
  || !Array.isArray(manifest?.entries)
  || !Array.isArray(manifest?.exclusions)
  || !Array.isArray(manifest?.unresolvedProvenance)
) {
  fail('TRUSTED_MANIFEST_IDENTITY');
}

const manifestPaths = new Set();
let manifestBytes = 0;
for (const entry of manifest.entries) {
  if (
    !entry
    || !isSafeRelativePath(entry.relativePath)
    || !allowedMimeExtension(entry.relativePath)
    || isExcludedRelativePath(entry.relativePath)
    || !Number.isSafeInteger(entry.bytes)
    || entry.bytes < 0
    || typeof entry.sha256 !== 'string'
    || !/^[0-9a-f]{64}$/.test(entry.sha256)
    || typeof entry.role !== 'string'
    || entry.role.length === 0
  ) {
    fail('TRUSTED_MANIFEST_INVALID_ENTRY');
  }
  if (manifestPaths.has(entry.relativePath)) fail('TRUSTED_MANIFEST_DUPLICATE_PATH');
  manifestPaths.add(entry.relativePath);
  manifestBytes += entry.bytes;
}
if (manifestBytes !== manifest.totalBytes || manifest.entries.length !== 29) {
  fail('TRUSTED_MANIFEST_TOTAL_MISMATCH');
}

const protectedRoots = [
  repositoryRoot,
  path.resolve(os.homedir()),
  path.join(process.env.LOCALAPPDATA || '', 'Packages'),
  path.join(process.env.APPDATA || '', 'Roaming')
].filter((value) => value && value !== path.sep);

const normalizedCase = (value) => process.platform === 'win32'
  ? value.toLowerCase()
  : value;

if (normalizedCase(targetPath) !== normalizedCase(path.resolve(authorizedTarget))) {
  fail('TARGET_UNAUTHORIZED');
}
if (protectedRoots.some((root) => {
  const a = normalizedCase(path.resolve(root));
  const b = normalizedCase(path.resolve(targetPath));
  return b === a;
})) {
  fail('TARGET_PROTECTED');
}

let sourceReal;
let targetRealParent;
try {
  sourceReal = await fs.realpath(sourcePath);
  targetRealParent = await fs.realpath(path.dirname(targetPath));
} catch (error) {
  fail(error?.code === 'ENOENT' ? 'SOURCE_OR_TARGET_PARENT_MISSING' : 'SOURCE_REALPATH');
}

const sourceIsWithinTarget = normalizedCase(sourceReal).startsWith(normalizedCase(targetPath) + path.sep);
const targetIsWithinSource = normalizedCase(targetPath).startsWith(normalizedCase(sourceReal) + path.sep);
if (sourceIsWithinTarget || targetIsWithinSource || normalizedCase(sourceReal) === normalizedCase(targetPath)) {
  fail('SOURCE_TARGET_OVERLAP');
}

let sourceStat;
try {
  sourceStat = await fs.lstat(sourcePath);
} catch {
  fail('SOURCE_MISSING');
}
if (sourceStat.isSymbolicLink() || !sourceStat.isDirectory()) fail('SOURCE_NOT_SAFE_DIRECTORY');

const listFiles = async (directoryPath, relativeDirectory = '') => {
  const entries = await fs.readdir(directoryPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
    const fullPath = path.join(directoryPath, entry.name);
    if (entry.isSymbolicLink()) fail(`SOURCE_SYMLINK:${relativePath}`);
    if (entry.isDirectory()) {
      files.push(...await listFiles(fullPath, relativePath));
    } else if (entry.isFile()) {
      files.push(relativePath);
    } else {
      fail(`SOURCE_UNSUPPORTED_ENTRY:${relativePath}`);
    }
  }
  return files;
};

const sourceFiles = await listFiles(sourceReal);
if (sourceFiles.length !== 29) fail(`SOURCE_FILE_COUNT:${sourceFiles.length}`);

let sourceBytes = 0;
for (const relativePath of sourceFiles) {
  if (!isSafeRelativePath(relativePath) || isExcludedRelativePath(relativePath) || !manifestPaths.has(relativePath)) {
    fail(`SOURCE_EXTRA_OR_INVALID:${relativePath}`);
  }
  const entry = manifest.entries.find((item) => item.relativePath === relativePath);
  const fullPath = path.join(sourceReal, ...relativePath.split('/'));
  const stat = await fs.lstat(fullPath);
  if (stat.isSymbolicLink() || !stat.isFile()) fail(`SOURCE_INVALID_ENTRY:${relativePath}`);
  if (Number(stat.size) !== entry.bytes) fail(`SOURCE_BYTE_MISMATCH:${relativePath}`);
  if (await sha256File(fullPath) !== entry.sha256) fail(`SOURCE_SHA256_MISMATCH:${relativePath}`);
  sourceBytes += Number(stat.size);
}
if (sourceBytes !== manifest.totalBytes) fail('SOURCE_TOTAL_BYTES_MISMATCH');

try {
  await fs.lstat(targetPath);
  fail('TARGET_EXISTS');
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

const tempDirectory = await fs.mkdtemp(path.join(targetRealParent, '.m2b1-inject-private-'));
const tempReal = await fs.realpath(tempDirectory);

let tempIdentityVerified = false;
const cleanupTemp = async () => {
  if (!tempIdentityVerified) return;
  try {
    const stat = await fs.lstat(tempReal);
    if (!stat.isSymbolicLink() && stat.isDirectory()
      && path.basename(tempReal).startsWith('.m2b1-inject-private-')
      && path.dirname(tempReal) === targetRealParent) {
      await fs.rm(tempReal, { recursive: true, force: false });
    }
  } catch {}
};

try {
  const tempStat = await fs.lstat(tempReal);
  tempIdentityVerified = !tempStat.isSymbolicLink()
    && tempStat.isDirectory()
    && path.dirname(tempReal) === targetRealParent
    && path.basename(tempReal).startsWith('.m2b1-inject-private-');
  if (!tempIdentityVerified) fail('TEMP_IDENTITY_VERIFY');

  for (const entry of manifest.entries) {
    const sourceFile = path.join(sourceReal, ...entry.relativePath.split('/'));
    const copiedFile = path.join(tempReal, ...entry.relativePath.split('/'));
    await fs.mkdir(path.dirname(copiedFile), { recursive: true });
    await fs.copyFile(sourceFile, copiedFile, fs.constants.COPYFILE_EXCL);
  }

  for (const entry of manifest.entries) {
    const copiedFile = path.join(tempReal, ...entry.relativePath.split('/'));
    const stat = await fs.lstat(copiedFile);
    if (stat.isSymbolicLink() || !stat.isFile() || Number(stat.size) !== entry.bytes) {
      throw new Error(`POST_COPY_MISSING_OR_MISMATCH:${entry.relativePath}`);
    }
    if (await sha256File(copiedFile) !== entry.sha256) {
      throw new Error(`POST_COPY_SHA256_MISMATCH:${entry.relativePath}`);
    }
  }

  const tempFiles = await listFiles(tempReal);
  if (tempFiles.length !== 29) throw new Error(`TEMP_FILE_COUNT:${tempFiles.length}`);

  let targetAppeared = true;
  try {
    await fs.lstat(targetPath);
  } catch (error) {
    if (error?.code === 'ENOENT') targetAppeared = false;
    else throw error;
  }
  if (targetAppeared) throw new Error('TARGET_APPEARED_AFTER_STAGING');

  await fs.rename(tempReal, targetPath);
  tempIdentityVerified = false;

  const targetFiles = await listFiles(targetPath);
  if (targetFiles.length !== 29) throw new Error(`TARGET_FILE_COUNT:${targetFiles.length}`);
  for (const entry of manifest.entries) {
    if (!targetFiles.includes(entry.relativePath)) throw new Error(`TARGET_MISSING_FILE:${entry.relativePath}`);
    const targetFile = path.join(targetPath, ...entry.relativePath.split('/'));
    const stat = await fs.lstat(targetFile);
    if (stat.isSymbolicLink() || !stat.isFile() || Number(stat.size) !== entry.bytes) {
      fail(`TARGET_MISSING_OR_MISMATCH:${entry.relativePath}`);
    }
    if (await sha256File(targetFile) !== entry.sha256) {
      fail(`TARGET_SHA256_MISMATCH:${entry.relativePath}`);
    }
  }

  process.stdout.write('M2B1_RESOURCE_INJECT_PASS files=29 bytes=200788894\n');
} catch (error) {
  await cleanupTemp();
  if (error?.code) {
    fail(error.code);
  }
  fail(error?.message || 'UNKNOWN');
}
