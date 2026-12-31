import { useEffect, useMemo, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { RunState, RunStep } from "@/dashboard/types"

const empty: RunState = {
  id: null,
  status: "idle",
  session: null,
  error: null,
  steps: [],
}

function observationSummary(step: RunStep) {
  const network = step.observation?.network
  if (!network) return "No network observation on this step."
  const failed = network.failed ?? []
  if (failed.length === 0) {
    return `Network settled in ${network.waitedMs ?? "?"} ms · ${network.requests ?? 0} request(s) · none failed`
  }
  return failed
    .map((request) => `${request.method ?? "REQ"} ${request.url ?? ""} → ${request.status ?? request.error ?? "failed"}`)
    .join(" · ")
}

export default function App() {
  const [run, setRun] = useState<RunState>(empty)
  const [selected, setSelected] = useState(0)
  const [portalKey, setPortalKey] = useState(0)

  useEffect(() => {
    const source = new EventSource("/api/run/events")
    source.onmessage = (event) => {
      const next = JSON.parse(event.data) as RunState
      setRun(next)
      if (next.steps.length > 0) {
        setSelected(next.steps.length - 1)
      }
      if (next.steps.length > 0 || next.status === "running") {
        setPortalKey(next.steps.length + (next.status === "running" ? 100 : 0))
      }
    }
    return () => source.close()
  }, [])

  const step = run.steps[selected] ?? null
  const hidden = useMemo(
    () => run.steps.find((item) => item.hiddenFailure) ?? null,
    [run.steps],
  )

  async function start() {
    setSelected(0)
    await fetch("/api/run/start", { method: "POST" })
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b px-6 py-4">
        <p className="text-xs tracking-wide text-muted-foreground uppercase">
          agent-browser · --observe demo
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-medium">Northline surplus allocation</h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              A scripted agent drives a real browser against a local sample portal.
              Each step shows the screenshot, accessibility snapshot, and the
              post-action observation, including failures the page hides.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{run.status}</Badge>
            {run.session ? <Badge variant="outline">{run.session}</Badge> : null}
            <Button onClick={start} disabled={run.status === "running"}>
              {run.status === "running" ? "Running…" : "Start allocation run"}
            </Button>
          </div>
        </div>
      </header>

      <main className="grid items-start gap-4 p-4 lg:grid-cols-[minmax(280px,380px)_1fr]">
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Sample portal</CardTitle>
              <CardDescription>
                Fictional lots and pickup sites on localhost. The agent never leaves this origin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <iframe
                key={portalKey}
                title="Northline Community Pantry sample portal"
                src="/portal/"
                className="h-[420px] w-full rounded-lg border bg-white"
              />
            </CardContent>
          </Card>

          {hidden ? (
            <Alert variant="destructive">
              <AlertTitle>Hidden failure caught by --observe</AlertTitle>
              <AlertDescription>
                Step {hidden.index + 1} ({hidden.title}) showed “Assigned successfully”
                in the portal, but the observation recorded{" "}
                {observationSummary(hidden)}.
              </AlertDescription>
            </Alert>
          ) : null}

          {run.error ? (
            <Alert variant="destructive">
              <AlertTitle>Run failed</AlertTitle>
              <AlertDescription>{run.error}</AlertDescription>
            </Alert>
          ) : null}
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[240px_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Steps</CardTitle>
              <CardDescription>Select a step to inspect what the browser did.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-1">
              {run.steps.length === 0 ? (
                <p className="text-sm text-muted-foreground">No steps yet. Start a run.</p>
              ) : (
                run.steps.map((item) => (
                  <button
                    key={item.index}
                    type="button"
                    onClick={() => setSelected(item.index)}
                    className={`rounded-lg border px-2 py-2 text-left text-sm ${
                      item.index === selected ? "border-foreground" : "border-transparent hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        {item.index + 1}. {item.title}
                      </span>
                      {item.hiddenFailure ? <Badge variant="destructive">caught</Badge> : null}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{item.command}</p>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{step ? step.title : "Step detail"}</CardTitle>
              <CardDescription>
                {step ? step.command : "Screenshot, accessibility snapshot, and --observe output."}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              {step?.hiddenFailure ? (
                <Alert variant="destructive">
                  <AlertTitle>Page claimed success; request failed</AlertTitle>
                  <AlertDescription>
                    Accessibility snapshot includes “Assigned successfully”.
                    `--observe` recorded {observationSummary(step)}.
                  </AlertDescription>
                </Alert>
              ) : null}

              {step?.screenshotUrl ? (
                <img
                  src={step.screenshotUrl}
                  alt={`Screenshot after ${step.title}`}
                  className="w-full rounded-lg border"
                />
              ) : (
                <p className="text-sm text-muted-foreground">No screenshot yet.</p>
              )}

              <Separator />

              <section>
                <h2 className="mb-2 text-sm font-medium">Accessibility snapshot</h2>
                <ScrollArea className="h-48 rounded-lg border">
                  <pre className="p-3 text-xs whitespace-pre-wrap">
                    {step?.snapshot ?? "—"}
                  </pre>
                </ScrollArea>
              </section>

              <section>
                <h2 className="mb-2 text-sm font-medium">--observe result</h2>
                <p className="mb-2 text-sm text-muted-foreground">
                  {step ? observationSummary(step) : "—"}
                </p>
                <ScrollArea className="h-56 rounded-lg border">
                  <pre className="p-3 text-xs whitespace-pre-wrap">
                    {step?.observation ? JSON.stringify(step.observation, null, 2) : "—"}
                  </pre>
                </ScrollArea>
              </section>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
