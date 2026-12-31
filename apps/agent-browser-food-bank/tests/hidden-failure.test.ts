import { describe, expect, test } from "bun:test"
import {
  detectHiddenFailure,
  observationFrom,
  parseCliJson,
} from "../src/agent/observe.ts"
import hiddenClick from "./fixtures/observe-hidden-failure.json"
import afterSnapshot from "./fixtures/snapshot-after-hidden-failure.json"
import openReply from "./fixtures/observe-open.json"

describe("hidden-failure detection", () => {
  test("catches a real --observe reply where the page succeeded and POST /api/assign returned 500", () => {
    const click = parseCliJson(JSON.stringify(hiddenClick))
    const observation = observationFrom(click)
    const snapshotText = afterSnapshot.data.snapshot

    expect(observation?.network?.failed).toEqual([
      { method: "POST", status: 500, url: "/api/assign" },
    ])
    expect(snapshotText).toContain("Assigned successfully")
    expect(
      detectHiddenFailure({
        snapshotText,
        observation,
      }),
    ).toBe(true)
  })

  test("does not flag a successful open observation", () => {
    const open = parseCliJson(JSON.stringify(openReply))
    expect(
      detectHiddenFailure({
        snapshotText: "Ready to allocate surplus lots.",
        observation: observationFrom(open),
      }),
    ).toBe(false)
  })

  test("does not flag a success message when observe recorded no failed requests", () => {
    expect(
      detectHiddenFailure({
        snapshotText: 'StaticText "Assigned successfully"',
        observation: {
          network: { failed: [], requests: 1, settled: true, waitedMs: 90 },
        },
      }),
    ).toBe(false)
  })
})
