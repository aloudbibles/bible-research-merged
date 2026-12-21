import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { devLibraryPlugin } from './scripts/bible/devLibraryPlugin.js'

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
            'local-output/b2-cuvs-ui-candidate',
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

export default defineConfig({
  plugins: [
    react(),
    devLibraryPlugin(dirname(fileURLToPath(import.meta.url))),
    reviewedThemeChainV3DevPlugin(),
    cuvsUiFingerprintCandidateDevPlugin(),
  ],
  server: { port: 5173, strictPort: true },
})
