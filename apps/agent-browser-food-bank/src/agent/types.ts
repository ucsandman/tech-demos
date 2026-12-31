export type FailedRequest = {
  method?: string
  status?: number
  url?: string
  error?: string
}

export type ObservationNetwork = {
  waitedMs?: number
  settled?: boolean
  requests?: number
  pending?: unknown[]
  pendingMore?: number
  failed?: FailedRequest[]
  failedMore?: number
  pageErrors?: string[]
}

export type Observation = {
  skipped?: string
  error?: string
  origin?: string
  snapshot?: unknown
  network?: ObservationNetwork
}

export type CliEnvelope = {
  success: boolean
  data: Record<string, unknown> | null
  error: string | null
  code?: string
}

export type RunStep = {
  index: number
  title: string
  command: string
  screenshotUrl: string | null
  snapshot: string | null
  observation: Observation | null
  cli: CliEnvelope | null
  hiddenFailure: boolean
  pageClaim: string | null
}

export type RunState = {
  id: string | null
  status: "idle" | "running" | "done" | "error"
  session: string | null
  error: string | null
  steps: RunStep[]
}
