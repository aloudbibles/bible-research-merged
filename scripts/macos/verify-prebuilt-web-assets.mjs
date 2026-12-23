#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const exitWithError = (code, detail) => {
  const suffix = detail ? `: ${detail}` : '';
  process.stderr.write(`${code}${suffix}\n`);
  process.exitCode = 1;
};

const parseArguments = (argv) => {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--candidate') {
      result.candidate = argv[index + 1];
      index += 1;
    } else if (argument === '--manifest') {
      result.manifest = argv[index + 1];
      index += 1;
    } else {
      exitWithError('M2B0_USAGE', `unknown argument ${argument}`);
      return null;
    }
  }
  return result;
};

const isSafeRelativePath = (relativePath) =>
  typeof relativePath === 'string'
  && relativePath.length > 0
  && !relativePath.startsWith('/')
  && !relativePath.includes('\\')
  && !relativePath.includes('..')
  && !relativePath.includes('//')
  && !relativePath.split('/').some((part) => part === '' || part === '.' || part === '..');

const isExcludedRelativePath = (relativePath) => {
  const normalized = relativePath.toLowerCase();
  return normalized.startsWith('jnd/')
    || normalized.includes('/jnd/')
    || normalized.endsWith('brm-fingerprint-cuvs.sqlite')
    || normalized.endsWith('.sqlite-wal')
    || normalized.endsWith('.sqlite-shm')
    || normalized.endsWith('.bak');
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

const listFiles = async (directoryPath, relativeDirectory = '') => {
  const entries = await fs.readdir(directoryPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = relativeDirectory
      ? `${relativeDirectory}/${entry.name}`
      : entry.name;
    const fullPath = path.join(directoryPath, entry.name);
    if (entry.isSymbolicLink()) {
      exitWithError('M2B0_SYMLINK_REJECTED', relativePath);
      return null;
    }
    if (entry.isDirectory()) {
      const nested = await listFiles(fullPath, relativePath);
      if (nested === null) {
        return null;
      }
      files.push(...nested);
    } else if (entry.isFile()) {
      files.push(relativePath);
    } else {
      exitWithError('M2B0_FILE_NOT_REGULAR', relativePath);
      return null;
    }
  }
  return files;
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

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..', '..');
const argumentsValue = parseArguments(process.argv.slice(2));
if (argumentsValue === null) {
  process.exit(1);
}
if (!argumentsValue.candidate) {
  exitWithError('M2B0_USAGE', '--candidate is required');
  process.exit(1);
}

const manifestPath = argumentsValue.manifest
  ? path.resolve(argumentsValue.manifest)
  : path.join(repositoryRoot, 'docs', 'architecture', 'BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json');
const candidatePath = path.resolve(argumentsValue.candidate);

let manifest;
try {
  manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
} catch {
  exitWithError('M2B0_MANIFEST_READ');
  process.exit(1);
}

if (
  manifest?.schemaVersion !== 1
  || manifest?.candidateId !== 'BRM-MACOS-M2B0-WEB-ASSET-CANDIDATE-V1'
  || manifest?.sourceConfidence !== 'SOURCE_PARTIAL'
  || !Array.isArray(manifest?.entries)
  || !Array.isArray(manifest?.exclusions)
  || !Array.isArray(manifest?.unresolvedProvenance)
) {
  exitWithError('M2B0_MANIFEST_INVALID');
  process.exit(1);
}

const manifestPaths = new Set();
let manifestBytes = 0;
const orderedManifestPaths = manifest.entries.map((entry) => entry?.relativePath);
for (const entry of manifest.entries) {
  if (
    !entry
    || !isSafeRelativePath(entry.relativePath)
    || !Number.isSafeInteger(entry.bytes)
    || entry.bytes < 0
    || typeof entry.sha256 !== 'string'
    || !/^[0-9a-f]{64}$/.test(entry.sha256)
    || typeof entry.role !== 'string'
    || entry.role.length === 0
  ) {
    exitWithError('M2B0_MANIFEST_INVALID', 'malformed entry');
    process.exit(1);
  }
  if (isExcludedRelativePath(entry.relativePath)) {
    exitWithError('M2B0_EXCLUDED_FILE', entry.relativePath);
    process.exit(1);
  }
  if (!allowedMimeExtension(entry.relativePath)) {
    exitWithError('M2B0_MIME_MISMATCH', entry.relativePath);
    process.exit(1);
  }
  if (manifestPaths.has(entry.relativePath)) {
    exitWithError('M2B0_DUPLICATE_PATH', entry.relativePath);
    process.exit(1);
  }
  manifestPaths.add(entry.relativePath);
  manifestBytes += entry.bytes;
}

const sortedManifestPaths = [...orderedManifestPaths].sort((left, right) =>
  left < right ? -1 : left > right ? 1 : 0);
for (let index = 0; index < orderedManifestPaths.length; index += 1) {
  if (orderedManifestPaths[index] !== sortedManifestPaths[index]) {
    exitWithError('M2B0_MANIFEST_INVALID', 'entries are not sorted by relativePath');
    process.exit(1);
  }
}
if (
  manifest.entries.length !== manifest.totalFiles
  || manifestBytes !== manifest.totalBytes
) {
  exitWithError('M2B0_MANIFEST_INVALID', 'totalFiles or totalBytes mismatch');
  process.exit(1);
}

let candidateStat;
try {
  candidateStat = await fs.lstat(candidatePath);
} catch {
  exitWithError('M2B0_CANDIDATE_NOT_FOUND');
  process.exit(1);
}
if (candidateStat.isSymbolicLink()) {
  exitWithError('M2B0_SYMLINK_REJECTED', 'candidate root');
  process.exit(1);
}
if (!candidateStat.isDirectory()) {
  exitWithError('M2B0_CANDIDATE_NOT_FOUND', 'candidate root is not a directory');
  process.exit(1);
}

const actualPaths = await listFiles(candidatePath);
if (actualPaths === null) {
  process.exit(1);
}
const actualSet = new Set(actualPaths);

for (const actualPath of actualPaths) {
  if (!isSafeRelativePath(actualPath)) {
    exitWithError('M2B0_PATH_INVALID', actualPath);
    process.exit(1);
  }
  if (isExcludedRelativePath(actualPath)) {
    exitWithError('M2B0_EXCLUDED_FILE', actualPath);
    process.exit(1);
  }
  if (!manifestPaths.has(actualPath)) {
    exitWithError('M2B0_EXTRA_FILE', actualPath);
    process.exit(1);
  }
}
for (const manifestPathEntry of manifestPaths) {
  if (!actualSet.has(manifestPathEntry)) {
    exitWithError('M2B0_MISSING_FILE', manifestPathEntry);
    process.exit(1);
  }
}

for (const entry of manifest.entries) {
  const fullPath = path.join(candidatePath, ...entry.relativePath.split('/'));
  let stat;
  try {
    stat = await fs.lstat(fullPath);
  } catch {
    exitWithError('M2B0_MISSING_FILE', entry.relativePath);
    process.exit(1);
  }
  if (stat.isSymbolicLink()) {
    exitWithError('M2B0_SYMLINK_REJECTED', entry.relativePath);
    process.exit(1);
  }
  if (!stat.isFile()) {
    exitWithError('M2B0_FILE_NOT_REGULAR', entry.relativePath);
    process.exit(1);
  }
  if (Number(stat.size) !== entry.bytes) {
    exitWithError('M2B0_BYTES_MISMATCH', entry.relativePath);
    process.exit(1);
  }
  const actualSha256 = await sha256File(fullPath);
  if (actualSha256 !== entry.sha256) {
    exitWithError('M2B0_SHA256_MISMATCH', entry.relativePath);
    process.exit(1);
  }
  if (
    Number(stat.size) === 289927168
    && actualSha256 === 'cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f'
  ) {
    exitWithError('M2B0_EXCLUDED_FILE', entry.relativePath);
    process.exit(1);
  }
  if (entry.relativePath.endsWith('.sqlite') || entry.relativePath.endsWith('.db')) {
    if (entry.relativePath.endsWith('.sqlite-wal') || entry.relativePath.endsWith('.sqlite-shm')) {
      exitWithError('M2B0_EXCLUDED_FILE', entry.relativePath);
      process.exit(1);
    }
  }
  const expectedMime = allowedMimeExtension(entry.relativePath);
  if (!expectedMime) {
    exitWithError('M2B0_MIME_MISMATCH', entry.relativePath);
    process.exit(1);
  }
}

process.stdout.write(`M2B0_VERIFY_PASS files=${manifest.entries.length} bytes=${manifest.totalBytes}\n`);
