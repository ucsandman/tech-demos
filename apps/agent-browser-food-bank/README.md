# agent-browser food bank demo

Local demo of [agent-browser](https://agent-browser.dev/) `--observe`. A scripted agent allocates fictional surplus food on a mock pantry portal. The dashboard shows each step's screenshot, accessibility snapshot, and the real post-action observation.

One assignment paints **Assigned successfully** while `POST /portal/api/assign` returns HTTP 500. `--observe` records that failed request.

All portal names, lots, and sites are sample data.

## One-time browser install

`bun install` pins `agent-browser@0.45.1`, but Chrome for Testing is a separate download:

```bash
bunx agent-browser install
```

On Linux, also install the browser's system libraries if needed:

```bash
bunx agent-browser install --with-deps
```

## Run

```bash
bun install && bun run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) and start the allocation run.

The mock portal is also at [http://127.0.0.1:8787/portal/](http://127.0.0.1:8787/portal/). The agent only opens that loopback origin, in a fresh `--session`, with `--allowed-domains "127.0.0.1,localhost"`.

## Test

```bash
bun test
```

The hidden-failure test uses JSON captured from a real `agent-browser --observe click` reply.
