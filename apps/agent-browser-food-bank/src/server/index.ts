import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { AllocationRun } from "../agent/run.ts"
import { assignLot, getPortalState, resetPortal } from "../../portal/store.ts"

const PORT = Number(process.env.PORT ?? 8787)
const APP_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..")
const RUN_DIR = join(APP_ROOT, ".runs")
const DIST_DIR = join(APP_ROOT, "dist")

const run = new AllocationRun()

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  })
}

function portalFile(pathname: string) {
  const relative = pathname === "/portal" || pathname === "/portal/" ? "index.html" : pathname.replace(/^\/portal\/?/, "")
  const file = Bun.file(join(APP_ROOT, "portal", relative))
  return file
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url)

    if (url.pathname === "/portal/api/state" && req.method === "GET") {
      return json(getPortalState())
    }
    if (url.pathname === "/portal/api/reset" && req.method === "POST") {
      resetPortal()
      return json({ ok: true })
    }
    if (url.pathname === "/portal/api/assign" && req.method === "POST") {
      const body = (await req.json()) as { lotId?: string; siteId?: string }
      const result = assignLot(body.lotId ?? "", body.siteId ?? "")
      return json(result.body, result.status)
    }

    if (url.pathname.startsWith("/portal")) {
      const file = portalFile(url.pathname)
      if (await file.exists()) {
        return new Response(file)
      }
      return new Response("Not found", { status: 404 })
    }

    if (url.pathname === "/api/run" && req.method === "GET") {
      return json(run.state)
    }

    if (url.pathname === "/api/run/start" && req.method === "POST") {
      if (run.state.status === "running") {
        return json({ error: "A run is already in progress" }, 409)
      }
      void run.start(RUN_DIR)
      return json({ ok: true })
    }

    if (url.pathname === "/api/run/events" && req.method === "GET") {
      const stream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder()
          const send = (state: unknown) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(state)}\n\n`))
          }
          const unsubscribe = run.subscribe(send)
          req.signal.addEventListener("abort", () => {
            unsubscribe()
            controller.close()
          })
        },
      })
      return new Response(stream, {
        headers: {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
        },
      })
    }

    const screenshot = url.pathname.match(/^\/runs\/([^/]+)\/(step-\d+\.png)$/)
    if (screenshot) {
      const file = Bun.file(join(RUN_DIR, screenshot[1], screenshot[2]))
      if (await file.exists()) {
        return new Response(file, { headers: { "content-type": "image/png" } })
      }
      return new Response("Not found", { status: 404 })
    }

    if (existsSync(DIST_DIR)) {
      const path = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\//, "")
      const file = Bun.file(join(DIST_DIR, path))
      if (await file.exists()) return new Response(file)
    }

    return new Response("Northline sample portal is at /portal/", { status: 404 })
  },
})

console.log(`Food-bank demo server on http://127.0.0.1:${server.port}`)
console.log(`Sample portal: http://127.0.0.1:${server.port}/portal/`)
