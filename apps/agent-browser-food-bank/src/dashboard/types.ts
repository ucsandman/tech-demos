export type FailedRequest = {
  method?: string
  status?: number
  url?: string
  error?: string
}

export type Observation = {
  skipped?: string
  error?: string
  origin?: string
  snapshot?: unknown
  network?: {
    waitedMs?: number
    settled?: boolean
    requests?: number
    pending?: unknown[]
    failed?: FailedRequest[]
    pageErrors?: string[]
  }
}

export type RunStep = {
  index: number
  title: string
  command: string
  screenshotUrl: string | null
  snapshot: string | null
  observation: Observation | null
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
