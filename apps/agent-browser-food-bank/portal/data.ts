export type Lot = {
  id: string
  name: string
  quantity: string
  expires: string
}

export type Site = {
  id: string
  name: string
  neighborhood: string
}

export const SAMPLE_LOTS: Lot[] = [
  { id: "NL-04", name: "Honeycrisp apples", quantity: "40 crates · 120 kg", expires: "2027-01-04" },
  { id: "NL-11", name: "Sourdough trays", quantity: "12 trays · 48 loaves", expires: "2027-01-02" },
  { id: "NL-19", name: "Oat milk crates", quantity: "18 crates · 216 cartons", expires: "2027-01-03" },
  { id: "NL-22", name: "Canned pinto beans", quantity: "6 cases · 72 cans", expires: "2027-06-18" },
]

export const SAMPLE_SITES: Site[] = [
  { id: "riverside", name: "Riverside Shelter", neighborhood: "Eastbank" },
  { id: "oak-street", name: "Oak Street Kitchen", neighborhood: "Midtown" },
  { id: "harbor", name: "Harbor Night Market", neighborhood: "Dockside" },
  { id: "maple", name: "Maple After-School", neighborhood: "Northline" },
]

/** This lot's assign request fails after the portal already painted success. */
export const HIDDEN_FAILURE_LOT_ID = "NL-19"

export const SCRIPT: { lotId: string; siteId: string }[] = [
  { lotId: "NL-04", siteId: "riverside" },
  { lotId: "NL-11", siteId: "oak-street" },
  { lotId: "NL-19", siteId: "harbor" },
  { lotId: "NL-22", siteId: "maple" },
]
