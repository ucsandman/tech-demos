import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { parseCliJson } from "./observe.ts"
import type { CliEnvelope } from "./types.ts"

const APP_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..")

export type BrowserCli = {
  session: string
  run: (args: string[], options?: { observe?: boolean }) => Promise<CliEnvelope>
  close: () => Promise<void>
}

function binaryPath() {
  return join(APP_ROOT, "node_modules/.bin/agent-browser")
}

export function createBrowserCli(session: string): BrowserCli {
  const bin = binaryPath()

  async function run(args: string[], options?: { observe?: boolean }): Promise<CliEnvelope> {
    const command = [
      bin,
      "--session",
      session,
      "--allowed-domains",
      "127.0.0.1,localhost",
      "--json",
    ]
    if (options?.observe) command.push("--observe")
    command.push(...args)

    const proc = Bun.spawn(command, {
      cwd: APP_ROOT,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        ...process.env,
        AGENT_BROWSER_SESSION: session,
      },
    })
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ])
    const raw = stdout.trim() || stderr.trim()
    try {
      const envelope = parseCliJson(raw)
      if (!envelope.success) {
        throw new Error(envelope.error || `agent-browser failed: ${args.join(" ")}`)
      }
      return envelope
    } catch (error) {
      if (exitCode !== 0) {
        throw new Error(
          `agent-browser ${args.join(" ")} exited ${exitCode}: ${stderr || stdout || String(error)}`,
        )
      }
      throw error
    }
  }

  return {
    session,
    run,
    async close() {
      try {
        await run(["close"])
      } catch {
        // Session may already be gone.
      }
    },
  }
}
