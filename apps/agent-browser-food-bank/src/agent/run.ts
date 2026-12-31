import { mkdir } from "node:fs/promises"
import { SAMPLE_LOTS, SAMPLE_SITES, SCRIPT } from "../../portal/data.ts"
import { createBrowserCli } from "./cli.ts"
import { detectHiddenFailure, observationFrom } from "./observe.ts"
import type { CliEnvelope, RunState, RunStep } from "./types.ts"

const PORTAL_URL = "http://127.0.0.1:8787/portal/"

type Listener = (state: RunState) => void

function emptyState(): RunState {
  return { id: null, status: "idle", session: null, error: null, steps: [] }
}

function snapshotText(envelope: CliEnvelope): string | null {
  const snapshot = envelope.data?.snapshot
  return typeof snapshot === "string" ? snapshot : null
}

function refsOf(envelope: CliEnvelope): Record<string, { role?: string; name?: string }> {
  const refs = envelope.data?.refs
  if (!refs || typeof refs !== "object") return {}
  return refs as Record<string, { role?: string; name?: string }>
}

function findRef(
  refs: Record<string, { role?: string; name?: string }>,
  role: string,
  name: string,
) {
  const match = Object.entries(refs).find(
    ([, value]) => value.role === role && value.name === name,
  )
  if (!match) {
    throw new Error(`No ${role} named "${name}" in the current snapshot`)
  }
  return `@${match[0]}`
}

export class AllocationRun {
  state: RunState = emptyState()
  private listeners = new Set<Listener>()
  private running = false

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    listener(this.state)
    return () => this.listeners.delete(listener)
  }

  private emit() {
    for (const listener of this.listeners) listener(this.state)
  }

  async resetPortal() {
    await fetch("http://127.0.0.1:8787/portal/api/reset", { method: "POST" })
  }

  async start(runDir: string) {
    if (this.running) {
      throw new Error("A run is already in progress")
    }
    this.running = true
    const id = crypto.randomUUID()
    const session = `food-bank-${id.slice(0, 8)}`
    this.state = { id, status: "running", session, error: null, steps: [] }
    this.emit()

    const cli = createBrowserCli(session)
    const shotDir = `${runDir}/${id}`
    await mkdir(shotDir, { recursive: true })

    try {
      await this.resetPortal()
      await this.captureStep({
        cli,
        shotDir,
        title: "Open sample portal",
        command: `open ${PORTAL_URL}`,
        action: () => cli.run(["open", PORTAL_URL], { observe: true }),
      })

      for (const assignment of SCRIPT) {
        const lot = SAMPLE_LOTS.find((item) => item.id === assignment.lotId)!
        const site = SAMPLE_SITES.find((item) => item.id === assignment.siteId)!
        const interactive = await cli.run(["snapshot", "-i"])
        const refs = refsOf(interactive)
        const selectRef = findRef(refs, "combobox", `Pickup site for ${lot.id}`)
        await this.captureStep({
          cli,
          shotDir,
          title: `Choose ${site.name} for ${lot.id}`,
          command: `select ${selectRef} ${site.name}`,
          action: () =>
            cli.run(["select", selectRef, site.name, "--by", "label"], { observe: true }),
        })

        const afterSelect = await cli.run(["snapshot", "-i"])
        const buttonRef = findRef(refsOf(afterSelect), "button", `Assign lot ${lot.id}`)
        await this.captureStep({
          cli,
          shotDir,
          title: `Assign ${lot.id} (${lot.name})`,
          command: `click ${buttonRef}`,
          action: () => cli.run(["click", buttonRef], { observe: true }),
        })
      }

      this.state = { ...this.state, status: "done" }
      this.emit()
    } catch (error) {
      this.state = {
        ...this.state,
        status: "error",
        error: error instanceof Error ? error.message : String(error),
      }
      this.emit()
    } finally {
      await cli.close()
      this.running = false
    }
  }

  private async captureStep(input: {
    cli: ReturnType<typeof createBrowserCli>
    shotDir: string
    title: string
    command: string
    action: () => Promise<CliEnvelope>
  }) {
    const cliResult = await input.action()
    const observation = observationFrom(cliResult)
    const index = this.state.steps.length
    const screenshotPath = `${input.shotDir}/step-${index}.png`
    await input.cli.run(["screenshot", "--full", screenshotPath])
    const snapshot = await input.cli.run(["snapshot"])
    const text = snapshotText(snapshot)
    const step: RunStep = {
      index,
      title: input.title,
      command: input.command,
      screenshotUrl: `/runs/${this.state.id}/step-${index}.png`,
      snapshot: text,
      observation,
      cli: cliResult,
      hiddenFailure: detectHiddenFailure({ snapshotText: text, observation }),
      pageClaim: text?.includes("Assigned successfully") ? "Assigned successfully" : null,
    }
    this.state = { ...this.state, steps: [...this.state.steps, step] }
    this.emit()
  }
}
