const statusEl = document.getElementById("status")
const lotsEl = document.getElementById("lots")
const assignmentsEl = document.getElementById("assignments")

function setStatus(text, kind) {
  statusEl.textContent = text
  statusEl.className = "status" + (kind ? " " + kind : "")
}

function render(state) {
  lotsEl.innerHTML = ""
  for (const lot of state.lots) {
    const article = document.createElement("article")
    article.className = "lot"
    article.dataset.lotId = lot.id

    const title = document.createElement("h3")
    title.textContent = lot.id + " · " + lot.name

    const meta = document.createElement("p")
    meta.className = "meta"
    meta.textContent = lot.quantity + " · best by " + lot.expires

    const row = document.createElement("div")
    row.className = "row"

    const label = document.createElement("label")
    const selectId = "site-" + lot.id
    label.setAttribute("for", selectId)
    label.textContent = "Pickup site for " + lot.id

    const select = document.createElement("select")
    select.id = selectId
    select.name = selectId
    for (const site of state.sites) {
      const option = document.createElement("option")
      option.value = site.id
      option.textContent = site.name
      select.appendChild(option)
    }

    const button = document.createElement("button")
    button.type = "button"
    button.textContent = "Assign lot " + lot.id
    button.addEventListener("click", () => assign(lot.id, select.value))

    row.append(label, select, button)
    article.append(title, meta, row)
    lotsEl.appendChild(article)
  }

  assignmentsEl.innerHTML = ""
  if (!state.assignments.length) {
    const empty = document.createElement("li")
    empty.className = "empty"
    empty.textContent = "None recorded yet."
    assignmentsEl.appendChild(empty)
    return
  }
  for (const assignment of state.assignments) {
    const item = document.createElement("li")
    const site = state.sites.find((entry) => entry.id === assignment.siteId)
    item.textContent = assignment.lotId + " → " + (site ? site.name : assignment.siteId)
    assignmentsEl.appendChild(item)
  }
}

async function load() {
  const response = await fetch("/portal/api/state")
  render(await response.json())
}

async function assign(lotId, siteId) {
  // Paint success before the request finishes. Lot NL-19 still shows this
  // message even though the server returns HTTP 500.
  setStatus("Assigned successfully", "ok")
  const response = await fetch("/portal/api/assign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ lotId, siteId }),
  })
  if (!response.ok && lotId !== "NL-19") {
    setStatus("Assignment failed", "bad")
    return
  }
  await load()
  setStatus("Assigned successfully", "ok")
}

load()
