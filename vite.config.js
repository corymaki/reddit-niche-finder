import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Dev-only middleware that runs the /api/*.js Vercel functions locally, so
// `npm run dev` works fully without the Vercel CLI. In production these same
// files are deployed as real Vercel serverless functions and this is unused.
function apiDevServer() {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next()
        const route = req.url.split('?')[0].replace(/^\/api\//, '').replace(/\/+$/, '')
        try {
          const mod = await server.ssrLoadModule(`/api/${route}.js`)
          const handler = mod.default
          if (typeof handler !== 'function') throw new Error(`No handler exported for /api/${route}`)

          // Collect + parse the JSON body, like Vercel does for you.
          req.body = await new Promise((resolve) => {
            let data = ''
            req.on('data', (c) => (data += c))
            req.on('end', () => {
              try {
                resolve(data ? JSON.parse(data) : {})
              } catch {
                resolve({})
              }
            })
          })

          // Shim the Vercel response helpers onto the Node res object.
          res.status = (code) => {
            res.statusCode = code
            return res
          }
          res.json = (obj) => {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(obj))
            return res
          }

          await handler(req, res)
        } catch (err) {
          console.error(`[api] /api/${route} error:`, err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: err.message }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Load .env / .env.local into process.env so the dev API middleware (and the
  // serverless handlers it loads) can read the secrets via process.env.
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [react(), apiDevServer()],
    server: { port: 3000 },
  }
})
