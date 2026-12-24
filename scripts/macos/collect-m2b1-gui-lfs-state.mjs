#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const parseArgs = (args) => {
  const parsed = {};
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (!key.startsWith('--') || index + 1 >= args.length) {
      throw new Error(`Invalid argument: ${key}`);
    }
    parsed[key.slice(2)] = args[index + 1];
    index += 1;
  }
  if (!parsed.output || !parsed.candidate || !parsed.manifest) {
    throw new Error('--output, --candidate, and --manifest are required');
  }
  return parsed;
};

const commandOutput = (command, args) => {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  return {
    exitCode: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    error: result.error ? result.error.message : null,
  };
};

const sha256File = async (filePath) => {
  const hash = crypto.createHash('sha256');
  for await (const chunk of createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
};

const readTextFile = async (filePath) => {
  const data = await fs.readFile(filePath);
  if (data.length >= 2 && data[0] === 0xff && data[1] === 0xfe) {
    return data.subarray(2).toString('utf16le');
  }
  if (data.length >= 2 && data[0] === 0xfe && data[1] === 0xff) {
    const swapped = Buffer.from(data.subarray(2));
    for (let index = 0; index + 1 < swapped.length; index += 2) {
      const current = swapped[index];
      swapped[index] = swapped[index + 1];
      swapped[index + 1] = current;
    }
    return swapped.toString('utf16le');
  }
  return data.toString('utf8');
};

const readLfsFiles = (output) => output
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => {
    const match = line.match(/^([0-9a-f]{64})\s+([*-])\s+(.+)$/);
    if (!match) return { parseError: true, line: line.slice(0, 200) };
    return { oid: match[1], indexState: match[2], relativePath: match[3] };
  });

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  const version = commandOutput('git', ['lfs', 'version']);
  const listed = commandOutput('git', ['lfs', 'ls-files', '--long']);
  const lfsFiles = readLfsFiles(listed.stdout);
  const entries = [];

  for (const file of lfsFiles) {
    if (file.parseError) {
      entries.push(file);
      continue;
    }
    const filePath = path.resolve(file.relativePath);
    let exists = false;
    let isPointer = null;
    let actualSha256 = null;
    try {
      const stat = await fs.lstat(filePath);
      exists = stat.isFile() && !stat.isSymbolicLink();
      if (exists) {
        const handle = await fs.open(filePath, 'r');
        try {
          const prefix = Buffer.alloc(160);
          const { bytesRead } = await handle.read(prefix, 0, prefix.length, 0);
          const beginning = prefix.subarray(0, bytesRead).toString('utf8');
          isPointer = beginning.startsWith('version https://git-lfs.github.com/spec/v1\n');
        } finally {
          await handle.close();
        }
        if (!isPointer) actualSha256 = await sha256File(filePath);
      }
    } catch {
      exists = false;
    }
    entries.push({
      relativePath: file.relativePath,
      oid: file.oid,
      indexState: file.indexState,
      existsOnRunner: exists,
      isPointer,
      actualContentSha256: actualSha256,
      contentMatchesLfsObject: actualSha256 === file.oid,
    });
  }

  const manifest = JSON.parse(await fs.readFile(args.manifest, 'utf8'));
  const verifierOutputPath = args['verifier-output'];
  const verifierOutput = verifierOutputPath
    ? await readTextFile(verifierOutputPath).catch(() => '')
    : '';
  const verifierExitCode = Number.parseInt(args['verifier-exit-code'] || '125', 10);
  const lfsStatus = {
    gitLfsVersion: version.stdout.trim() || version.stderr.trim() || null,
    gitLfsVersionExitCode: version.exitCode,
    gitLfsListCommand: 'git lfs ls-files --long',
    gitLfsListExitCode: listed.exitCode,
    checkoutActionLfsEnabled: true,
    trackedPathCount: entries.filter((entry) => entry.relativePath).length,
    uniqueObjectCount: new Set(entries.filter((entry) => entry.oid).map((entry) => entry.oid)).size,
    trackedFiles: entries,
    allTrackedFilesExist: entries.length > 0
      && entries.every((entry) => entry.existsOnRunner === true),
    allTrackedFilesHaveContentNotPointers: entries.length > 0
      && entries.every((entry) => entry.isPointer === false),
    allTrackedContentMatchesLfsObject: entries.length > 0
      && entries.every((entry) => entry.contentMatchesLfsObject === true),
    remoteDownloadEvidence: 'not-established-by-post-checkout-file-state',
    billingMeasurement: 'unknown; GitHub LFS billing is not observable from this runner diagnostic',
  };

  const verifierSummary = verifierOutput.match(/M2B0_VERIFY_PASS files=(\d+) bytes=(\d+)/);
  const assetVerification = {
    verifier: 'scripts/macos/verify-prebuilt-web-assets.mjs',
    candidateRoot: path.relative(process.cwd(), path.resolve(args.candidate)).split(path.sep).join('/'),
    candidateRootExists: await fs.stat(args.candidate).then((stat) => stat.isDirectory()).catch(() => false),
    exitCode: verifierExitCode,
    passed: verifierExitCode === 0 && verifierSummary !== null,
    outputSummary: verifierSummary
      ? `M2B0_VERIFY_PASS files=${verifierSummary[1]} bytes=${verifierSummary[2]}`
      : (verifierOutput.match(/M2B0_[A-Z0-9_]+(?: [^\r\n]*)?/) || [null])[0],
    manifestEntryCount: Array.isArray(manifest.entries) ? manifest.entries.length : null,
    manifestTotalBytes: Number.isSafeInteger(manifest.totalBytes) ? manifest.totalBytes : null,
    aggregateSha256: 'not-defined-by-M2B0-manifest; each of the 29 manifest files is checked individually',
  };

  const state = {
    schemaVersion: 1,
    capturedAt: new Date().toISOString(),
    run: {
      id: process.env.GITHUB_RUN_ID || null,
      commitSha: process.env.GITHUB_SHA || null,
      branch: process.env.GITHUB_REF_NAME || null,
    },
    lfs: lfsStatus,
    assets: assetVerification,
  };
  await fs.mkdir(path.dirname(path.resolve(args.output)), { recursive: true });
  await fs.writeFile(args.output, `${JSON.stringify(state, null, 2)}\n`, { flag: 'wx' });
  process.stdout.write(`M2B1_LFS_TRACKED_PATHS=${lfsStatus.trackedPathCount}\n`);
  process.stdout.write(`M2B1_LFS_UNIQUE_OBJECTS=${lfsStatus.uniqueObjectCount}\n`);
  process.stdout.write(`M2B1_LFS_ALL_CONTENT_HASHES_MATCH=${lfsStatus.allTrackedContentMatchesLfsObject}\n`);
  process.stdout.write(`M2B1_M2B0_VERIFIER_EXIT_CODE=${assetVerification.exitCode}\n`);
  process.stdout.write(`M2B1_M2B0_MANIFEST_FILES=${assetVerification.manifestEntryCount}\n`);
  process.stdout.write(`M2B1_M2B0_MANIFEST_TOTAL_BYTES=${assetVerification.manifestTotalBytes}\n`);
  process.stdout.write('M2B1_LFS_REMOTE_DOWNLOAD=NOT_INFERRED_FROM_LOCAL_FILE_PRESENCE\n');
  process.stdout.write('M2B1_GITHUB_LFS_BILLING=UNKNOWN\n');
};

main().catch((error) => {
  process.stderr.write(`M2B1_LFS_DIAGNOSTIC_ERROR=${error.message}\n`);
  process.exitCode = 1;
});
