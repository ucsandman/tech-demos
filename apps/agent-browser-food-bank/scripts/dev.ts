import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const server = Bun.spawn(["bun", "run", "src/server/index.ts"], {
  cwd: root,
  stdout: "inherit",
  stderr: "inherit",
  env: process.env,
})

const vite = Bun.spawn(["bunx", "vite", "--host", "127.0.0.1", "--port", "5173"], {
  cwd: root,
  stdout: "inherit",
  stderr: "inherit",
  env: process.env,
})

function shutdown() {
  server.kill()
  vite.kill()
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)

const exit = await Promise.race([server.exited, vite.exited])
shutdown()
process.exit(exit)
