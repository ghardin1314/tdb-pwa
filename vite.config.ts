import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import tsconfigPaths from 'vite-tsconfig-paths'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  server: {
    port: 3737,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  resolve: {
    alias: {
      '@tanstack/browser-db-sqlite-persistence': path.resolve(
        __dirname,
        'node_modules/@tanstack/browser-db-sqlite-persistence/src/index.ts',
      ),
      '@tanstack/db-sqlite-persistence-core': path.resolve(
        __dirname,
        'node_modules/@tanstack/db-sqlite-persistence-core/src/index.ts',
      ),
    },
  },
  optimizeDeps: {
    exclude: [
      '@tanstack/browser-db-sqlite-persistence',
      '@tanstack/db-sqlite-persistence-core',
      '@journeyapps/wa-sqlite',
    ],
  },
  plugins: [
    {
      name: `serve-wasm-files`,
      configureServer(server) {
        const wasmHandler = (req: { url?: string }, res: { writeHead: (status: number, headers: Record<string, string | number>) => void; end: (content: Buffer) => void }, next: () => void) => {
          const urlWithoutQuery = (req.url ?? ``).split(`?`)[0]
          if (!urlWithoutQuery.endsWith(`.wasm`)) {
            return next()
          }

          const fsPrefix = `/@fs`
          let filePath: string | undefined
          if (urlWithoutQuery.startsWith(fsPrefix)) {
            filePath = urlWithoutQuery.slice(fsPrefix.length)
          }

          if (!filePath || !fs.existsSync(filePath)) {
            return next()
          }

          const content = fs.readFileSync(filePath)
          res.writeHead(200, {
            'Content-Type': `application/wasm`,
            'Content-Length': content.byteLength,
            'Cache-Control': `no-cache`,
          })
          res.end(content)
        }

        server.middlewares.stack.unshift({
          route: ``,
          handle: wasmHandler,
        })
      },
    },
    devtools(),
    tsconfigPaths({ projects: ['./tsconfig.json'] }),
    tanstackStart(),
    viteReact(),
    tailwindcss(),
  ],
})

export default config
