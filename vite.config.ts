import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { devLibraryPlugin } from './scripts/bible/devLibraryPlugin.js'
import { createHash } from 'node:crypto'

function reviewedThemeChainV3DevPlugin() {
  return {
    name: 'brm-reviewed-theme-chain-v3-preview',
    configureServer(server: { middlewares: import('connect').NextHandleFunction }) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith('/__brm_theme_chain_v3/')) {
          next()
          return
        }
        const match = /^\/__brm_theme_chain_v3\/(MARK_2KINGS_LEGACY_V2|LUKE_1SAMUEL_V2)\/(candidate\.sqlite|candidate\.manifest\.json)$/.exec(request.url)
        if (!match) {
          response.statusCode = 404
          response.end('Candidate unavailable')
          return
        }
        const root = resolve(dirname(fileURLToPath(import.meta.url)), 'local-input/reviewed-theme-chain-v3')
        const filePath = join(root, match[1], match[2])
        try {
          const bytes = await readFile(filePath)
          response.statusCode = 200
          response.setHeader('Cache-Control', 'no-store')
          response.setHeader('Content-Type', match[2].endsWith('.json') ? 'application/json' : 'application/vnd.sqlite3')
          response.end(bytes)
        } catch {
          response.statusCode = 404
          response.setHeader('Cache-Control', 'no-store')
          response.end('Candidate unavailable')
        }
      })
    },
  }
}

function cuvsUiFingerprintCandidateDevPlugin() {
  return {
    name: 'brm-cuvs-ui-fingerprint-candidate',
    configureServer(server: { middlewares: import('connect').NextHandleFunction }) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith('/__brm_cuvs_ui_candidate/')) {
          next()
          return
        }
        const name = request.url.slice('/__brm_cuvs_ui_candidate/'.length)
        if (name !== 'BRM_CUVS_FINGERPRINT_UI_V1.sqlite') {
          response.statusCode = 404
          response.end('Candidate unavailable')
          return
        }
        try {
          const bytes = await readFile(resolve(
            dirname(fileURLToPath(import.meta.url)),
            'assets/fingerprint/cuvs-ui-v1',
            name,
          ))
          response.statusCode = 200
          response.setHeader('Cache-Control', 'no-store')
          response.setHeader('Content-Type', 'application/vnd.sqlite3')
          response.end(bytes)
        } catch {
          response.statusCode = 404
          response.end('Candidate unavailable')
        }
      })
    },
  }
}

function cuvsUiFingerprintCandidateProductionPlugin(enabled: boolean) {
  return {
    name: 'brm-cuvs-ui-fingerprint-candidate-production',
    async generateBundle() {
      if (!enabled) return
      const root = dirname(fileURLToPath(import.meta.url))
      const candidatePath = resolve(root, 'assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite')
      const manifestPath = resolve(root, 'assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.manifest.json')
      const [candidateBytes, manifestBytes] = await Promise.all([
        readFile(candidatePath),
        readFile(manifestPath),
      ])
      const manifest = JSON.parse(manifestBytes.toString('utf8')) as {
        candidate: { size: number; sha256: string }
      }
      const sha256 = createHash('sha256').update(candidateBytes).digest('hex')
      if (candidateBytes.byteLength !== manifest.candidate.size ||
          sha256 !== manifest.candidate.sha256) {
        throw new Error('Isolated CUVS UI candidate asset identity mismatch.')
      }
      this.emitFile({
        type: 'asset',
        fileName: 'fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite',
        source: candidateBytes,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.manifest.json',
        source: manifestBytes,
      })
    },
  }
}

function bundledBibleProductionPlugin(enabled: boolean) {
  return {
    name: 'brm-bundled-bible-library',
    async generateBundle() {
      if (!enabled) return
      const root = resolve(dirname(fileURLToPath(import.meta.url)), 'local-output/b5-2-bundled-bible/assets/bible')
      const relativeFiles = [
        'bundled-library-index.json',
        'CUVS/CUVS.db',
        'CUVS/CUVS.txt',
        'CUVS/CUVS.manifest.json',
        'KJV/KJV.db',
        'KJV/KJV.txt',
        'KJV/KJV.manifest.json',
        'bundled/bibles.sqlite',
        'bundled/bibles.manifest.json',
      ]
      for (const relative of relativeFiles) {
        const bytes = await readFile(join(root, relative))
        this.emitFile({
          type: 'asset',
          fileName: `assets/bible/${relative}`,
          source: bytes,
        })
      }
    },
  }
}

function combinedIdentityAndInventoryPlugin(enabled: boolean) {
  return {
    name: 'brm-bible-bundled-cuvs-ui-v1-identity',
    async generateBundle() {
      if (!enabled) return
      const root = dirname(fileURLToPath(import.meta.url))
      const candidateDb = await readFile(resolve(root, 'assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite'))
      const candidateManifestBytes = await readFile(resolve(root, 'assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.manifest.json'))
      const candidateManifest = JSON.parse(candidateManifestBytes.toString('utf8')) as {
        candidate: { size: number; sha256: string }
      }
      const candidateSha = createHash('sha256').update(candidateDb).digest('hex')
      if (candidateDb.byteLength !== 17506304 ||
          candidateSha !== '29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15' ||
          candidateDb.byteLength !== candidateManifest.candidate.size ||
          candidateSha !== candidateManifest.candidate.sha256) {
        throw new Error('Combined CUVS UI candidate asset identity mismatch.')
      }

      const cuvsFingerprint = await readFile(resolve(root, 'assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite'))
      const kjvFingerprint = await readFile(resolve(root, 'assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite'))
      const cuvsFingerprintSha = createHash('sha256').update(cuvsFingerprint).digest('hex')
      const kjvFingerprintSha = createHash('sha256').update(kjvFingerprint).digest('hex')
      if (cuvsFingerprint.byteLength !== 289927168 ||
          cuvsFingerprintSha !== 'cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f' ||
          kjvFingerprint.byteLength !== 84320256 ||
          kjvFingerprintSha !== 'e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67') {
        throw new Error('Combined native Fingerprint asset identity mismatch.')
      }

      const bundledRoot = resolve(root, 'local-output/b5-2-bundled-bible/assets/bible')
      const bundledFiles = [
        ['bundled-library-index.json', 'assets/bible/bundled-library-index.json', undefined],
        ['CUVS/CUVS.db', 'assets/bible/CUVS/CUVS.db', 844800],
        ['CUVS/CUVS.txt', 'assets/bible/CUVS/CUVS.txt', 3159350],
        ['CUVS/CUVS.manifest.json', 'assets/bible/CUVS/CUVS.manifest.json', 278],
        ['KJV/KJV.db', 'assets/bible/KJV/KJV.db', 866304],
        ['KJV/KJV.txt', 'assets/bible/KJV/KJV.txt', 4106803],
        ['KJV/KJV.manifest.json', 'assets/bible/KJV/KJV.manifest.json', 276],
        ['bundled/bibles.sqlite', 'assets/bible/bundled/bibles.sqlite', 1716224],
        ['bundled/bibles.manifest.json', 'assets/bible/bundled/bibles.manifest.json', 1529],
      ] as const
      const expected = new Map([
        ['assets/bible/CUVS/CUVS.db', ['d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3', 844800]],
        ['assets/bible/CUVS/CUVS.txt', ['55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3', 3159350]],
        ['assets/bible/CUVS/CUVS.manifest.json', ['148bc7eb64eca753984d93ca110d35b46ae34ad57f4059d08e72a3167b960d2e', 278]],
        ['assets/bible/KJV/KJV.db', ['2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873', 866304]],
        ['assets/bible/KJV/KJV.txt', ['8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715', 4106803]],
        ['assets/bible/KJV/KJV.manifest.json', ['d4748c1b97d8e8825ce4538b46a79ad46459d6dab0c82ab560efe9066df8c244', 276]],
        ['assets/bible/bundled/bibles.sqlite', ['75414041703e350872bdf5762665a0575f3b57b69e6aad596dd684f1809369dc', 1716224]],
        ['assets/bible/bundled/bibles.manifest.json', ['151d81d23498302ca3f1f84b68a1337416e91f84a54a1c2f71234a53698eecb6', 1529]],
      ] as const)
      for (const [relative, output, size] of bundledFiles) {
        const bytes = await readFile(join(bundledRoot, relative))
        if (size !== undefined) {
          const sha = createHash('sha256').update(bytes).digest('hex')
          const identity = expected.get(output)
          if (!identity || bytes.byteLength !== size || sha !== identity[0]) {
            throw new Error(`Combined bundled Scripture identity mismatch: ${output}`)
          }
        }
      }

      const bundledIndexBytes = await readFile(join(bundledRoot, 'bundled-library-index.json'))
      const bundledIndex = JSON.parse(bundledIndexBytes.toString('utf8')) as {
        format?: string
        version?: number
        works?: Record<string, unknown>
      }
      if (bundledIndex.format !== 'BRMBundledBibleLibrary' ||
          bundledIndex.version !== 1 ||
          JSON.stringify(Object.keys(bundledIndex.works ?? {}).sort()) !== JSON.stringify(['CUVS', 'KJV'])) {
        throw new Error('Combined bundled Bible resource index mismatch.')
      }

      const inventory = {
        format: 'BRM_B5_2_E1_COMBINED_RESOURCE_MANIFEST',
        version: 1,
        mode: 'bible-bundled-cuvs-ui-v1',
        cuvsScripture: {
          database: { byteLength: 844800, sha256: 'd7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3' },
          content: { byteLength: 3159350, sha256: '55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3' },
        },
        kjvScripture: {
          database: { byteLength: 866304, sha256: '2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873' },
          content: { byteLength: 4106803, sha256: '8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715' },
        },
        cuvsFingerprintCandidate: { byteLength: candidateDb.byteLength, sha256: candidateSha },
        cuvsFingerprintNative: { byteLength: cuvsFingerprint.byteLength, sha256: cuvsFingerprintSha },
        kjvFingerprintNative: { byteLength: kjvFingerprint.byteLength, sha256: kjvFingerprintSha },
      }
      this.emitFile({
        type: 'asset',
        fileName: 'combined-resource-manifest.json',
        source: JSON.stringify(inventory, null, 2) + '\n',
      })
    },
  }
}

function isolatedLightIdentityAndInventoryPlugin(enabled: boolean) {
  return {
    name: 'brm-b5-2-f-isolated-light-identity',
    async generateBundle() {
      if (!enabled) return
      const root = dirname(fileURLToPath(import.meta.url))

      const candidateDb = await readFile(resolve(root, 'assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite'))
      const candidateManifestBytes = await readFile(resolve(root, 'assets/fingerprint/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.manifest.json'))
      const candidateManifest = JSON.parse(candidateManifestBytes.toString('utf8')) as {
        candidate: { size: number; sha256: string }
      }
      const candidateSha = createHash('sha256').update(candidateDb).digest('hex')
      if (candidateDb.byteLength !== 17506304 ||
          candidateSha !== '29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15' ||
          candidateDb.byteLength !== candidateManifest.candidate.size ||
          candidateSha !== candidateManifest.candidate.sha256) {
        throw new Error('Isolated CUVS UI candidate asset identity mismatch.')
      }

      const kjvFingerprint = await readFile(resolve(root, 'assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite'))
      const kjvManifestBytes = await readFile(resolve(root, 'assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json'))
      const kjvManifest = JSON.parse(kjvManifestBytes.toString('utf8')) as {
        byteLength: number
        sha256: string
      }
      const kjvSha = createHash('sha256').update(kjvFingerprint).digest('hex')
      if (kjvFingerprint.byteLength !== 84320256 ||
          kjvSha !== 'e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67' ||
          kjvFingerprint.byteLength !== kjvManifest.byteLength ||
          kjvSha !== kjvManifest.sha256) {
        throw new Error('Isolated native KJV Fingerprint asset identity mismatch.')
      }

      const cuvsFormal = await readFile(resolve(root, 'assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite'))
      const cuvsFormalSha = createHash('sha256').update(cuvsFormal).digest('hex')
      if (cuvsFormal.byteLength !== 289927168 ||
          cuvsFormalSha !== 'cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f') {
        throw new Error('Frozen formal CUVS Fingerprint identity mismatch.')
      }

      const bundledRoot = resolve(root, 'local-output/b5-2-bundled-bible/assets/bible')
      const bundledFiles = [
        ['bundled-library-index.json', 'assets/bible/bundled-library-index.json', undefined],
        ['CUVS/CUVS.db', 'assets/bible/CUVS/CUVS.db', 844800],
        ['CUVS/CUVS.txt', 'assets/bible/CUVS/CUVS.txt', 3159350],
        ['CUVS/CUVS.manifest.json', 'assets/bible/CUVS/CUVS.manifest.json', 278],
        ['KJV/KJV.db', 'assets/bible/KJV/KJV.db', 866304],
        ['KJV/KJV.txt', 'assets/bible/KJV/KJV.txt', 4106803],
        ['KJV/KJV.manifest.json', 'assets/bible/KJV/KJV.manifest.json', 276],
        ['bundled/bibles.sqlite', 'assets/bible/bundled/bibles.sqlite', 1716224],
        ['bundled/bibles.manifest.json', 'assets/bible/bundled/bibles.manifest.json', 1529],
      ] as const
      const expected = new Map([
        ['assets/bible/CUVS/CUVS.db', ['d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3', 844800]],
        ['assets/bible/CUVS/CUVS.txt', ['55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3', 3159350]],
        ['assets/bible/CUVS/CUVS.manifest.json', ['148bc7eb64eca753984d93ca110d35b46ae34ad57f4059d08e72a3167b960d2e', 278]],
        ['assets/bible/KJV/KJV.db', ['2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873', 866304]],
        ['assets/bible/KJV/KJV.txt', ['8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715', 4106803]],
        ['assets/bible/KJV/KJV.manifest.json', ['d4748c1b97d8e8825ce4538b46a79ad46459d6dab0c82ab560efe9066df8c244', 276]],
        ['assets/bible/bundled/bibles.sqlite', ['75414041703e350872bdf5762665a0575f3b57b69e6aad596dd684f1809369dc', 1716224]],
        ['assets/bible/bundled/bibles.manifest.json', ['151d81d23498302ca3f1f84b68a1337416e91f84a54a1c2f71234a53698eecb6', 1529]],
      ] as const)
      for (const [relative, output, size] of bundledFiles) {
        const bytes = await readFile(join(bundledRoot, relative))
        if (size !== undefined) {
          const sha = createHash('sha256').update(bytes).digest('hex')
          const identity = expected.get(output)
          if (!identity || bytes.byteLength !== size || sha !== identity[0]) {
            throw new Error(`Isolated bundled Scripture identity mismatch: ${output}`)
          }
        }
      }

      this.emitFile({ type: 'asset', fileName: 'fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite', source: candidateDb })
      this.emitFile({ type: 'asset', fileName: 'fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.manifest.json', source: candidateManifestBytes })

      for (const [relative, output] of [
        ['bundled-library-index.json', 'assets/bible/bundled-library-index.json'],
        ['CUVS/CUVS.db', 'assets/bible/CUVS/CUVS.db'],
        ['CUVS/CUVS.txt', 'assets/bible/CUVS/CUVS.txt'],
        ['CUVS/CUVS.manifest.json', 'assets/bible/CUVS/CUVS.manifest.json'],
        ['KJV/KJV.db', 'assets/bible/KJV/KJV.db'],
        ['KJV/KJV.txt', 'assets/bible/KJV/KJV.txt'],
        ['KJV/KJV.manifest.json', 'assets/bible/KJV/KJV.manifest.json'],
        ['bundled/bibles.sqlite', 'assets/bible/bundled/bibles.sqlite'],
        ['bundled/bibles.manifest.json', 'assets/bible/bundled/bibles.manifest.json'],
      ] as const) {
        this.emitFile({ type: 'asset', fileName: output, source: await readFile(join(bundledRoot, relative)) })
      }

      this.emitFile({
        type: 'asset',
        fileName: `assets/brm-fingerprint-kjv.sqlite`,
        source: kjvFingerprint,
      })
      this.emitFile({
        type: 'asset',
        fileName: `assets/brm-fingerprint-kjv.manifest.json`,
        source: kjvManifestBytes,
      })

      const inventory = {
        format: 'BRM_B5_2_F_ISOLATED_RESOURCE_MANIFEST',
        version: 1,
        mode: 'bible-bundled-cuvs-ui-v1-light',
        cuvsFingerprintNativeExcluded: {
          byteLength: cuvsFormal.byteLength,
          sha256: cuvsFormalSha,
        },
        cuvsFingerprintCandidate: { byteLength: candidateDb.byteLength, sha256: candidateSha },
        kjvFingerprintNative: { byteLength: kjvFingerprint.byteLength, sha256: kjvSha },
      }
      this.emitFile({
        type: 'asset',
        fileName: 'isolated-resource-manifest.json',
        source: JSON.stringify(inventory, null, 2) + '\n',
      })
    },
  }
}

function isolatedLightNativeAssetAliasPlugin(enabled: boolean) {
  return {
    name: 'brm-b5-2-f-isolated-native-assets',
    load(id: string) {
      if (!enabled) return null
      const normalized = id.replace(/\\/g, '/')
      if (normalized.endsWith('/src/platform/browser/nativeFingerprintAssets.ts')) {
        return readFileSync(resolve(
          dirname(fileURLToPath(import.meta.url)),
          'src/platform/browser/nativeFingerprintAssetsLight.ts',
        ), 'utf8')
      }
      return null
    },
  }
}

export default defineConfig(({ mode }) => {
  const isolatedLightProduction = mode === 'production' ||
    mode === 'bible-bundled-cuvs-ui-v1-light'
  const cuvsUiCandidateProduction = mode === 'cuvs-ui-v1' ||
    mode === 'bible-bundled-cuvs-ui-v1' || isolatedLightProduction
  const bundledBibleProduction = mode === 'bible-bundled-candidate' ||
    mode === 'bible-bundled-cuvs-ui-v1' || isolatedLightProduction
  const combinedProduction = mode === 'bible-bundled-cuvs-ui-v1'
  return {
    plugins: [
      react(),
      isolatedLightNativeAssetAliasPlugin(isolatedLightProduction),
      devLibraryPlugin(dirname(fileURLToPath(import.meta.url))),
      reviewedThemeChainV3DevPlugin(),
      cuvsUiFingerprintCandidateDevPlugin(),
      cuvsUiFingerprintCandidateProductionPlugin(cuvsUiCandidateProduction),
      bundledBibleProductionPlugin(bundledBibleProduction),
      combinedIdentityAndInventoryPlugin(combinedProduction),
      isolatedLightIdentityAndInventoryPlugin(isolatedLightProduction),
    ],
    define: {
      'import.meta.env.BRM_B5_CUVS_UI_CANDIDATE': JSON.stringify(
        cuvsUiCandidateProduction ? '1' : '0',
      ),
      'import.meta.env.BRM_B5_BUNDLED_BIBLE': JSON.stringify(
        bundledBibleProduction ? '1' : '0',
      ),
      'import.meta.env.BRM_B5_COMBINED': JSON.stringify(
        combinedProduction ? '1' : '0',
      ),
    },
    server: { port: 5173, strictPort: true },
  }
})
