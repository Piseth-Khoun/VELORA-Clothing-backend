import { app } from './app.js'
import { assertSupabaseConfigured, env } from './config/env.js'

assertSupabaseConfigured()

const server = app.listen(env.PORT, () => {
  console.log(`Offset Club API listening on http://localhost:${env.PORT}`)
})

server.on('error', (error) => {
  console.error('API server failed to start:', error)
  process.exitCode = 1
})
