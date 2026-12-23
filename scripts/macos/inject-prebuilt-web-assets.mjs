#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const parseArguments = (argv) => {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--source' || argument === '--target' || argument === '--manifest') {
      result[argument.slice(2)] = argv[index + 1];
      index += 1;
    } else {
      process.stderr.write(`M2B1_INJECT_USAGE_FAIL unknown argument ${argument}\n`);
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
  && !relativePath.includes('..')
  && !relativePath.includes('//')
  && !relativePath.split('/').some((part) => part === '' || part === '.' || part === '..');

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..', '..');
const args = parseArguments(process.argv.slice(2));
if (args === null) process.exit(2);
if (!args.source || !args.target) {
  process.stderr.write('M2B1_INJECT_USAGE_FAIL --source and --target are required\n');
  process.exit(2);
}

const manifestPath = args.manifest
  ? path.resolve(args.manifest)
  : path.join(repositoryRoot, 'docs', 'architecture', 'BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json');
const sourcePath = path.resolve(args.source);
const targetPath = path.resolve(args.target);

let manifest;
try {
  manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
} catch {
  process.stderr.write('M2B1_RESOURCE_INJECT_FAIL MANIFEST_READ\n');
  process.exit(1);
}
if (
  manifest?.sourceConfidence !== 'SOURCE_PARTIAL'
  || manifest?.sourceGitHead !== null
  || manifest?.totalFiles !== 29
  || manifest?.totalBytes !== 200788894
  || !Array.isArray(manifest?.entries)
) {
  process.stderr.write('M2B1_RESOURCE_INJECT_FAIL TRUSTED_MANIFEST_IDENTITY\n');
  process.exit(1);
}

const listFiles = async (directoryPath, relativeDirectory = '') => {
  const entries = await fs.readdir(directoryPath, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relativePath = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
    const fullPath = path.join(directoryPath, entry.name);
    if (entry.isSymbolicLink()) {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_SYMLINK:${relativePath}\n`);
      return null;
    }
    if (entry.isDirectory()) {
      const nested = await listFiles(fullPath, relativePath);
      if (nested === null) return null;
      files.push(...nested);
    } else if (entry.isFile()) {
      files.push(relativePath);
    } else {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_UNSUPPORTED_ENTRY:${relativePath}\n`);
      return null;
    }
  }
  return files;
};

let sourceStat;
try {
  sourceStat = await fs.lstat(sourcePath);
} catch {
  process.stderr.write('M2B1_RESOURCE_INJECT_FAIL SOURCE_MISSING\n');
  process.exit(1);
}
if (sourceStat.isSymbolicLink() || !sourceStat.isDirectory()) {
  process.stderr.write('M2B1_RESOURCE_INJECT_FAIL SOURCE_NOT_DIRECTORY\n');
  process.exit(1);
}

const sourceFiles = await listFiles(sourcePath);
if (sourceFiles === null) process.exit(1);
const allowed = new Map(manifest.entries.map((entry) => [entry.relativePath, entry]));
if (sourceFiles.length !== 29) {
  process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_FILE_COUNT:${sourceFiles.length}\n`);
  process.exit(1);
}

let sourceBytes = 0;
for (const relativePath of sourceFiles) {
  if (!isSafeRelativePath(relativePath) || !allowed.has(relativePath)) {
    process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_EXTRA_OR_INVALID:${relativePath}\n`);
    process.exit(1);
  }
  if (/\.(?:wal|shm|bak)$/i.test(relativePath)) {
    process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_FORBIDDEN_FILE:${relativePath}\n`);
    process.exit(1);
  }
  const entry = allowed.get(relativePath);
  const fullPath = path.join(sourcePath, ...relativePath.split('/'));
  const stat = await fs.lstat(fullPath);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_INVALID_ENTRY:${relativePath}\n`);
    process.exit(1);
  }
  if (Number(stat.size) !== entry.bytes) {
    process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_BYTE_MISMATCH:${relativePath}\n`);
    process.exit(1);
  }
  const hash = await sha256File(fullPath);
  if (hash !== entry.sha256) {
    process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL SOURCE_SHA256_MISMATCH:${relativePath}\n`);
    process.exit(1);
  }
  sourceBytes += Number(stat.size);
}
if (sourceBytes !== manifest.totalBytes) {
  process.stderr.write('M2B1_RESOURCE_INJECT_FAIL SOURCE_TOTAL_BYTES_MISMATCH\n');
  process.exit(1);
}

try {
  const targetStat = await fs.lstat(targetPath);
  if (targetStat.isSymbolicLink() || !targetStat.isDirectory()) {
    process.stderr.write('M2B1_RESOURCE_INJECT_FAIL TARGET_NOT_SAFE_DIRECTORY\n');
    process.exit(1);
  }
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

await fs.mkdir(path.dirname(targetPath), { recursive: true });
const tempDirectory = await fs.mkdtemp(path.join(path.dirname(targetPath), '.m2b1-inject-'));

try {
  for (const entry of manifest.entries) {
    if (!isSafeRelativePath(entry.relativePath)) {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL DIRECTORY_TRAVERSAL:${entry.relativePath}\n`);
      process.exit(1);
    }
    const sourceFile = path.join(sourcePath, ...entry.relativePath.split('/'));
    const targetFile = path.join(tempDirectory, ...entry.relativePath.split('/'));
    await fs.mkdir(path.dirname(targetFile), { recursive: true });
    await fs.copyFile(sourceFile, targetFile, fs.constants.COPYFILE_EXCL);
    const targetStat = await fs.lstat(targetFile);
    if (targetStat.isSymbolicLink() || !targetStat.isFile()) {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL COPY_SYMLINK:${entry.relativePath}\n`);
      process.exit(1);
    }
  }

  for (const entry of manifest.entries) {
    const relativePath = entry.relativePath;
    const sourceFile = path.join(sourcePath, ...relativePath.split('/'));
    const copiedFile = path.join(tempDirectory, ...relativePath.split('/'));
    if (await sha256File(sourceFile) !== await sha256File(copiedFile)) {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL POST_COPY_SHA256_MISMATCH:${relativePath}\n`);
      process.exit(1);
    }
  }

  await fs.rm(targetPath, { recursive: true, force: true });
  await fs.rename(tempDirectory, targetPath);

  const targetFiles = await listFiles(targetPath);
  if (targetFiles === null) process.exit(1);
  if (targetFiles.length !== 29) {
    process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL TARGET_FILE_COUNT:${targetFiles.length}\n`);
    process.exit(1);
  }
  for (const entry of manifest.entries) {
    const relativePath = entry.relativePath;
    const targetFile = path.join(targetPath, ...relativePath.split('/'));
    const stat = await fs.lstat(targetFile);
    if (stat.isSymbolicLink() || !stat.isFile() || Number(stat.size) !== entry.bytes) {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL TARGET_MISSING_OR_MISMATCH:${relativePath}\n`);
      process.exit(1);
    }
    if (await sha256File(targetFile) !== entry.sha256) {
      process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL TARGET_SHA256_MISMATCH:${relativePath}\n`);
      process.exit(1);
    }
  }

  process.stdout.write(`M2B1_RESOURCE_INJECT_PASS target=${targetPath} files=29 bytes=200788894\n`);
} catch (error) {
  await fs.rm(tempDirectory, { recursive: true, force: true }).catch(() => {});
  process.stderr.write(`M2B1_RESOURCE_INJECT_FAIL ${error?.code || error?.message || 'UNKNOWN'}\n`);
  process.exit(1);
}
