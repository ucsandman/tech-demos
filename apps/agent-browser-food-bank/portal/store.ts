import {
  HIDDEN_FAILURE_LOT_ID,
  SAMPLE_LOTS,
  SAMPLE_SITES,
  type Lot,
  type Site,
} from "./data.ts"

export type Assignment = {
  lotId: string
  siteId: string
  recordedAt: string
}

type PortalState = {
  lots: Lot[]
  sites: Site[]
  assignments: Assignment[]
}

const state: PortalState = {
  lots: SAMPLE_LOTS,
  sites: SAMPLE_SITES,
  assignments: [],
}

export function resetPortal() {
  state.assignments = []
}

export function getPortalState() {
  return {
    sample: true,
    notice: "Fictional sample data for the agent-browser demo. Not a real food bank.",
    lots: state.lots,
    sites: state.sites,
    assignments: state.assignments,
    hiddenFailureLotId: HIDDEN_FAILURE_LOT_ID,
  }
}

export function assignLot(lotId: string, siteId: string): {
  status: number
  body: Record<string, unknown>
} {
  const lot = state.lots.find((item) => item.id === lotId)
  const site = state.sites.find((item) => item.id === siteId)
  if (!lot || !site) {
    return { status: 400, body: { ok: false, error: "Unknown lot or pickup site" } }
  }

  if (lotId === HIDDEN_FAILURE_LOT_ID) {
    return {
      status: 500,
      body: {
        ok: false,
        error: "Cold-chain hold: oat milk crates were not recorded",
        lotId,
        siteId,
      },
    }
  }

  state.assignments = state.assignments.filter((item) => item.lotId !== lotId)
  state.assignments.push({
    lotId,
    siteId,
    recordedAt: new Date().toISOString(),
  })
  return { status: 200, body: { ok: true, lotId, siteId } }
}
