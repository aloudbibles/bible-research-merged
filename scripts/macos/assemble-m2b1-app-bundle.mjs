#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const exitFail = (code, detail = '') => {
  const suffix = detail ? `:${detail}` : '';
  process.stderr.write(`M2B1_APP_BUNDLE_ASSEMBLY_FAIL ${code}${suffix}\n`);
  process.exit(1);
};

const parseArguments = (argv) => {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--package' || argument === '--package-sha256' || argument === '--target') {
      if (result[argument.slice(2)] !== undefined) return null;
      result[argument.slice(2)] = argv[index + 1];
      index += 1;
    } else {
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
  && !relativePath.includes('%')
  && !relativePath.split('/').some((part) =>
    part === '' || part === '.' || part === '..');

const sha256Buffer = (buffer) =>
  crypto.createHash('sha256').update(buffer).digest('hex');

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
    if (entry.isSymbolicLink()) exitFail('SYMLINK_REJECTED', relativePath);
    if (entry.isDirectory()) {
      files.push(...await listFiles(fullPath, relativePath));
    } else if (entry.isFile()) {
      files.push(relativePath);
    } else {
      exitFail('UNSUPPORTED_ENTRY', relativePath);
    }
  }
  return files;
};

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, '..', '..');
const manifestPath = path.join(
  repositoryRoot,
  'docs',
  'architecture',
  'BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json'
);
const args = parseArguments(process.argv.slice(2));
if (args === null || !args.package || !args['package-sha256'] || !args.target) {
  exitFail('USAGE');
}
if (!/^[0-9a-f]{64}$/.test(args['package-sha256'])) {
  exitFail('PACKAGE_SHA_INVALID');
}

let manifest;
try {
  manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
} catch {
  exitFail('TRUSTED_MANIFEST_READ');
}

if (
  manifest?.schemaVersion !== 1
  || manifest?.candidateId !== 'BRM-MACOS-M2B0-WEB-ASSET-CANDIDATE-V1'
  || manifest?.sourceConfidence !== 'SOURCE_PARTIAL'
  || manifest?.sourceGitHead !== null
  || manifest?.totalFiles !== 29
  || manifest?.totalBytes !== 200788894
  || !Array.isArray(manifest?.entries)
) {
  exitFail('TRUSTED_MANIFEST_IDENTITY');
}

const manifestByPath = new Map();
let manifestBytes = 0;
for (const entry of manifest.entries) {
  if (
    !entry
    || !isSafeRelativePath(entry.relativePath)
    || !Number.isSafeInteger(entry.bytes)
    || entry.bytes < 0
    || typeof entry.sha256 !== 'string'
    || !/^[0-9a-f]{64}$/.test(entry.sha256)
  ) {
    exitFail('TRUSTED_MANIFEST_INVALID_ENTRY');
  }
  if (manifestByPath.has(entry.relativePath)) exitFail('TRUSTED_MANIFEST_DUPLICATE_PATH');
  manifestByPath.set(entry.relativePath, entry);
  manifestBytes += entry.bytes;
}
if (manifestBytes !== manifest.totalBytes || manifest.entries.length !== 29) {
  exitFail('TRUSTED_MANIFEST_TOTAL_MISMATCH');
}

const packagePath = path.resolve(args.package);
const targetPath = path.resolve(args.target);
if (path.basename(targetPath) !== 'BibleResearch.app') exitFail('TARGET_NAME_UNAUTHORIZED');
const targetParent = path.dirname(targetPath);
if (path.basename(targetParent) !== 'brm-m2b1-s5b') exitFail('TARGET_PARENT_UNAUTHORIZED');
if (targetParent === os.homedir()) exitFail('TARGET_PROTECTED');

let packageStat;
try {
  packageStat = await fs.lstat(packagePath);
} catch {
  exitFail('PACKAGE_MISSING');
}
if (packageStat.isSymbolicLink() || !packageStat.isFile()) exitFail('PACKAGE_NOT_SAFE_FILE');

const packageBytes = await fs.readFile(packagePath);
if (sha256Buffer(packageBytes) !== args['package-sha256']) {
  exitFail('PACKAGE_SHA_MISMATCH');
}

let zip;
try {
  zip = await JSZip.loadAsync(packageBytes);
} catch {
  exitFail('PACKAGE_ZIP_INVALID');
}

const normalizedEntries = new Map();
for (const entryName of Object.keys(zip.files)) {
  const entry = zip.files[entryName];
  if (entry.dir) continue;
  if (!isSafeRelativePath(entryName)) exitFail('PACKAGE_PATH_UNSAFE', entryName);
  if (normalizedEntries.has(entryName)) exitFail('PACKAGE_DUPLICATE_PATH', entryName);
  normalizedEntries.set(entryName, entry);
  const unixMode = Number(entry.unixPermissions || 0);
  if ((unixMode & 0o170000) === 0o120000) exitFail('PACKAGE_SYMLINK', entryName);
  if (unixMode && (unixMode & 0o170000) !== 0o100000) {
    exitFail('PACKAGE_SPECIAL_ENTRY', entryName);
  }
  if (!manifestByPath.has(entryName)) exitFail('PACKAGE_EXTRA_OR_UNLISTED', entryName);
  if (Number(entry._data?.uncompressedSize || 0) > manifestByPath.get(entryName).bytes + 1) {
    exitFail('PACKAGE_MEMBER_TOO_LARGE', entryName);
  }
}
if (normalizedEntries.size !== 29) {
  exitFail('PACKAGE_FILE_COUNT', String(normalizedEntries.size));
}
for (const [relativePath, entry] of manifestByPath) {
  if (!normalizedEntries.has(relativePath)) exitFail('PACKAGE_MISSING_FILE', relativePath);
  const expected = entry;
  const data = await normalizedEntries.get(relativePath).async('nodebuffer');
  if (data.length !== expected.bytes) exitFail('PACKAGE_BYTE_MISMATCH', relativePath);
  if (sha256Buffer(data) !== expected.sha256) exitFail('PACKAGE_SHA_MISMATCH_FILE', relativePath);
}

try {
  await fs.lstat(targetPath);
  exitFail('TARGET_EXISTS');
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

try {
  await fs.lstat(targetParent);
  const parentStat = await fs.stat(targetParent);
  if (!parentStat.isDirectory()) exitFail('TARGET_PARENT_NOT_DIRECTORY');
  const parentLstat = await fs.lstat(targetParent);
  if (parentLstat.isSymbolicLink()) exitFail('TARGET_PARENT_SYMLINK');
} catch (error) {
  if (error?.code === 'ENOENT') {
    await fs.mkdir(targetParent, { recursive: true });
  } else {
    throw error;
  }
}

const targetParentReal = await fs.realpath(targetParent);

const stagingPrefix = '.m2b1-app-bundle-private-';
const stagingPath = await fs.mkdtemp(path.join(targetParentReal, stagingPrefix));
const stagingReal = await fs.realpath(stagingPath);

let identityVerified = true;
const cleanup = async () => {
  if (!identityVerified) return;
  try {
    const stat = await fs.lstat(stagingReal);
    if (!stat.isSymbolicLink()
      && stat.isDirectory()
      && path.dirname(stagingReal) === targetParentReal
      && path.basename(stagingReal).startsWith(stagingPrefix)) {
      await fs.rm(stagingReal, { recursive: true, force: false });
    }
  } catch {}
};

try {
  const resourcesPath = path.join(stagingReal, 'Contents', 'Resources');
  const webPath = path.join(resourcesPath, 'web');
  await fs.mkdir(path.join(stagingReal, 'Contents', 'MacOS'), { recursive: true });
  await fs.mkdir(webPath, { recursive: true });
  const infoPlist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key><string>BibleResearch</string>
  <key>CFBundleIdentifier</key><string>com.aloudbibles.bible-research.m2b1</string>
  <key>CFBundleName</key><string>BibleResearch</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>0.1.0</string>
  <key>CFBundleVersion</key><string>1</string>
</dict>
</plist>
`;
  await fs.writeFile(path.join(stagingReal, 'Contents', 'Info.plist'), infoPlist, { flag: 'wx' });
  await fs.copyFile(manifestPath, path.join(resourcesPath, 'BRM-MACOS-M2B0-WEB-ASSET-IDENTITY-V1.json'), fs.constants.COPYFILE_EXCL);

  for (const [relativePath] of manifestByPath) {
    const data = await normalizedEntries.get(relativePath).async('nodebuffer');
    const destination = path.join(webPath, ...relativePath.split('/'));
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, data, { flag: 'wx' });
  }

  const webFiles = await listFiles(webPath);
  if (webFiles.length !== 29) exitFail('POST_EXTRACT_FILE_COUNT', String(webFiles.length));
  let extractedBytes = 0;
  for (const relativePath of webFiles) {
    const expected = manifestByPath.get(relativePath);
    if (!expected) exitFail('POST_EXTRACT_EXTRA', relativePath);
    const fullPath = path.join(webPath, ...relativePath.split('/'));
    const stat = await fs.lstat(fullPath);
    if (stat.isSymbolicLink() || !stat.isFile()) exitFail('POST_EXTRACT_INVALID_ENTRY', relativePath);
    if (Number(stat.size) !== expected.bytes) exitFail('POST_EXTRACT_BYTE_MISMATCH', relativePath);
    if (await sha256File(fullPath) !== expected.sha256) exitFail('POST_EXTRACT_SHA_MISMATCH', relativePath);
    extractedBytes += Number(stat.size);
  }
  if (extractedBytes !== manifest.totalBytes) exitFail('POST_EXTRACT_TOTAL_MISMATCH');

  await fs.rename(stagingReal, targetPath);
  identityVerified = false;
  process.stdout.write(`M2B1_APP_BUNDLE_ASSEMBLY_PASS target=${targetPath} files=29 bytes=${manifest.totalBytes}\n`);
} catch (error) {
  await cleanup();
  if (error?.code) exitFail(error.code);
  exitFail(error?.message || 'UNKNOWN');
}
