# Clockwork — build spec for Claude Code

**One-liner:** An AI analyst and risk officer for small funds. *It cuts risk on its own. It never adds risk without your name on it.*

Hackathon: tokens& Agentic Finance Hack (NYC). Track: Markets & Trading. Submission deadline 4:30 PM ET, so ship the core first and polish later.

## Stack (do not change)
- Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui, lucide-react
- API: Next.js route handlers in `app/api/**/route.ts` (deployed as Vercel functions)
- MongoDB Atlas via the official `mongodb` Node driver (cached client in `lib/mongo.ts`)
- You.com Search API for news with sources (`lib/youcom.ts`, check current docs at docs.you.com for the endpoint and header)
- Gemini via `@google/genai` (`lib/gemini.ts`, model from `GEMINI_MODEL` env, default a fast Flash model)
- Data is ingested by `scripts/ingest.py` (yfinance) into MongoDB. The app never calls Yahoo directly.
- Deploy: Vercel. Env vars: `MONGODB_URI`, `MONGODB_DB=clockwork`, `YOU_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `OWNER_NAME`

## Product philosophy (every screen must follow this)
1. **Show the receipts.** Every action shows owner, rule cited, data and sources.
2. **Asymmetric friction.** Risk-reducing actions run automatically if pre-approved in the mandate. Risk-adding actions require a typed signature.
3. **Show the reasoning first.** "Why" leads, numbers second, sources inline.
4. **Calm, not a casino.** No flashing tickers, no gradients. Color only for meaning: green = Agent acted, amber = Needs you, red = Blocked.
5. **The clock is the brand.** Each stock has a circular dial split into 4 phases (1 Break, 2 Value emerging, 3 Growth, 4 Euphoria) with two hands: deep-blue **Value** hand and gray **Price** hand. When the value hand is ahead, show the badge "Value ahead of price".

## Design system
- Feel: institutional investment memo. Bloomberg credibility, Linear polish.
- Background `#FAFAF7`, ink `#111827`, muted `#6B7280`, borders `#E5E7EB`, accent deep blue `#1E3A8A`.
- Tier colors: acted `#15803D`, needs-you `#B45309`, blocked `#B91C1C` (use soft tinted backgrounds for badges).
- Fonts: Inter (UI), IBM Plex Mono (numbers, tickers, timestamps) via `next/font`.
- Left sidebar nav, generous spacing, 12px radius cards, subtle 1px borders.

## Data model (MongoDB, db `clockwork`)
Written by `scripts/ingest.py`, see that file for exact fields.
- `stocks`: `{ ticker, name, sector, price, change1d, valueClock{phase, phaseName, score, signals[]}, priceClock{phase, phaseName, signals[], drawdownPct, ma200, high52}, gap: "value_ahead"|"aligned"|"price_ahead", news[] }`
- `mandate` (`_id: "default"`): `{ owner, maxPositionPct, maxSectorPct, reviewDrawdownPct, autoExitDrawdownPct, vetoKeywords[], preApprovedAutoActions[], approvedBy, approvedAt, ... }`
- `portfolio` (`_id: "default"`): `{ cashPct, holdings[{ ticker, bucket: "core"|"satellite", weightPct, costBasis, peakPrice, price, sector }] }`
- `proposals`: `{ _id, ticker, action: "buy"|"add", sizePct, bucket, thesis, killSignals[3], sources[], status: "pending"|"approved"|"rejected", createdAt, decidedBy?, decidedAt? }`
- `ledger`: `{ _id, ts, tier: "act"|"propose"|"block", ticker, action, rule, owner, approvedBy?, sources[], detail }`

News item shape: `{ title, url, source, date, label: "catalyst"|"red_flag"|"noise", summary }`.

## API routes
| Route | Does |
|---|---|
| `GET /api/stocks` | All stocks (without long news bodies) |
| `GET /api/stock?t=MDB` | One stock with news |
| `POST /api/news?t=MDB` | Fetch You.com news for a ticker, label each item with Gemini, save to `stocks.news` |
| `POST /api/scan` | Run the agent (see router). Returns `{ acted[], proposed[], blocked[] }` |
| `GET /api/proposals` | Pending first, then decided |
| `POST /api/approve` | `{ id, signer }` → signer must be non-empty. Execute, write ledger, return entry |
| `POST /api/reject` | `{ id, signer, reason }` |
| `GET /api/ledger` | Newest first |
| `GET /api/portfolio` | Holdings with live drawdown, sector exposure |
| `GET /api/mandate`, `PUT /api/mandate` | Read / update limits. Updating sets `approvedBy`, `approvedAt` |
| `POST /api/simulate` | `{ type: "shock", ticker, pct }` sets price = peak * (1 - pct/100). `{ type: "headline", ticker, text }` inserts a `red_flag` news item. `{ type: "reset" }` restores prices from `stocks`. |

## The agent: `lib/router.ts` (core logic, write unit-testable pure functions)
`scan()` does, in order:
1. **Holdings (risk-reducing, 🟢 Act if pre-approved):**
   - drawdown from `peakPrice` ≥ `autoExitDrawdownPct` and `exit_on_drawdown` pre-approved → remove holding, ledger `tier:"act"`, rule `"Auto-exit at -30% drawdown (pre-approved by <approvedBy> on <date>)"`.
   - `weightPct` > `maxPositionPct` and `trim_over_max_position` pre-approved → trim to the max, ledger `act`.
   - drawdown ≥ `reviewDrawdownPct` (but below exit) → create a proposal `action:"review"` (amber), no auto action.
2. **Candidates (risk-adding):** stocks with `gap === "value_ahead"` not already held, top 3 by `valueClock.score`.
   - 🔴 **Block** if any news item is `red_flag` or matches a `vetoKeywords` entry, or if adding `sizePct` (default 5, satellite) would push sector exposure over `maxSectorPct`. Ledger `tier:"block"` with the rule and the source URL.
   - 🟡 **Propose** otherwise: call Gemini with the stock's signals and news to write `thesis` (3 sentences, cite numbers) and exactly 3 `killSignals` (concrete, measurable). Save proposal, ledger `tier:"propose"`, `owner` = mandate owner, `approvedBy` empty until signed.
3. Never create a duplicate pending proposal for the same ticker.

`approve()` adds the holding (`costBasis = peakPrice = price`), sets proposal status, writes ledger entry with `approvedBy: signer`.

Gemini must return JSON (use a response schema). If Gemini or You.com fails, fall back to a template thesis built from the signals so the demo never breaks.

## Screens (product IA)
App shell: left sidebar (Workspace: Overview, Approvals · Research: Universe · Fund: Portfolio, Investment Policy, Audit trail) and a top bar (page title, "Paper portfolio" badge, last agent run, **Stress test**, **Run agent**, user chip).
1. **Overview** `/`: greeting, health strip (invested, largest position vs limit, largest sector vs limit, positions past review line), "Waiting for your signature", agent activity feed, "Business ahead of price" list, policy summary.
2. **Approvals** `/approvals` (old `/inbox` redirects): two-pane list + memo. Memo shows "Impact if approved" (size, sector before→after vs limit, cash after), thesis, fund memory, kill signals, sources, and a signature block (approve/reject; typed name must match owner).
3. **Universe** `/universe`: sortable table (company, sector, price, 1D, mini clock, business phase, market phase, signal, off high), search, filters, grid toggle. Row opens the stock sheet with tabs: Signals, News, Decisions.
4. **Portfolio** `/portfolio`: KPIs (positions, core, satellite, cash, contribution), holdings table with weight bars and drawdown-vs-review/exit bars, sector exposure.
5. **Investment Policy** `/policy`: policy statement (limits, drawdown rules, agent authority "may do without asking" vs "always requires your signature", prohibited terms), edit → sign.
6. **Audit trail** `/audit` (old `/ledger` redirects): filterable, searchable table with expandable rows and CSV export.
7. **Stress test**: top-bar sheet to shock a holding or publish a red-flag headline, then run the agent; clear all scenarios.

## `<ClockDial>` component
SVG circle, 4 quadrants labeled 1–4 starting at 12 o'clock clockwise, thin quadrant dividers, quadrant 2 lightly tinted (target zone). Value hand: blue, longer, points to the middle of the value phase quadrant. Price hand: gray, shorter. Sizes: `sm` (cards, 64px) and `lg` (sheet, 200px with labels). Animate hands on mount (300ms ease-out).

## Build order (ship in this order, commit after each)
1. Scaffold Next.js + Tailwind + shadcn, fonts, sidebar layout, `lib/mongo.ts`, `GET /api/stocks`.
2. `ClockDial` + Clock Board + stock Sheet (read-only).
3. `lib/router.ts`, `/api/scan`, `/api/proposals`, `/api/approve`, `/api/reject`, `/api/ledger`, `/api/portfolio`, `/api/mandate`, `/api/simulate`.
4. Inbox with signature dialog, Decision Log, Portfolio & Mandate, Simulation panel.
5. `lib/youcom.ts`, `lib/gemini.ts`, `/api/news`, Gemini memos in scan.
6. Polish, empty states, loading skeletons, deploy to Vercel.

## Rules for Claude Code
- Keep files small and typed. Shared types in `lib/types.ts`.
- Never expose API keys to the client. All external calls happen in route handlers.
- Every route returns JSON errors with a message, never a crash.
- Do not add features outside this spec without asking.
