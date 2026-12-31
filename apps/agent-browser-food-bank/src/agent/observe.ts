import type { CliEnvelope, Observation } from "./types.ts"

const SUCCESS_CLAIM = /assigned successfully/i

export function parseCliJson(raw: string): CliEnvelope {
  const trimmed = raw.trim()
  const start = trimmed.indexOf("{")
  const end = trimmed.lastIndexOf("}")
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("agent-browser did not return JSON")
  }
  return JSON.parse(trimmed.slice(start, end + 1)) as CliEnvelope
}

export function observationFrom(envelope: CliEnvelope | null): Observation | null {
  if (!envelope?.data || typeof envelope.data !== "object") return null
  const observation = envelope.data.observation
  if (!observation || typeof observation !== "object") return null
  return observation as Observation
}

export function failedRequests(observation: Observation | null) {
  return observation?.network?.failed ?? []
}

export function pageClaimsSuccess(snapshotText: string | null | undefined) {
  return Boolean(snapshotText && SUCCESS_CLAIM.test(snapshotText))
}

/**
 * The portal can paint "Assigned successfully" while the assign request failed.
 * agent-browser --observe records that failure under data.observation.network.failed.
 */
export function detectHiddenFailure(input: {
  snapshotText?: string | null
  observation?: Observation | null
}): boolean {
  if (!pageClaimsSuccess(input.snapshotText)) return false
  return failedRequests(input.observation ?? null).some((request) => {
    const status = request.status ?? 0
    return status >= 400 || Boolean(request.error)
  })
}
