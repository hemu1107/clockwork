# Clockwork

**An AI analyst and risk officer for small funds. It cuts risk on its own. It never adds risk without your name on it.**

Built at the tokens& Agentic Finance Hack (NYC, Dec 5, 2026) · Track: Markets & Trading

## The problem
Agents can already execute trades. Funds still don't let them, because when money is lost someone has to own the decision. Give an agent too little authority and it's useless; too much and it's dangerous.

## How Clockwork works
1. **Two clocks per stock.** The *value clock* reads business reality (return on equity trend, margin trend, free cash flow, debt trend, cash conversion). The *price clock* reads market behaviour (distance from 52-week high, 200-day average, 5-year range, institutional ownership, 3-month return). Each lands in one of four phases: Break, Value emerging, Growth, Euphoria. The opportunity is when the business has turned before the price has.
2. **A signed mandate.** Position limits, sector limits, a review line, an automatic-exit line, veto keywords and the list of pre-approved risk-reducing actions. Changing it requires a typed signature.
3. **Three authority levels.**

| Level | When | What the agent does |
|---|---|---|
| 🟢 Acts on its own | The action reduces risk **and** the mandate pre-approves it (exit at the drawdown limit, trim an oversized position) | Executes, cites the rule and who approved it in advance |
| 🟡 Proposes and waits | Anything that adds risk | Writes a memo (thesis + 3 measurable kill signals + sources) and waits for a named signature |
| 🔴 Blocks | A red flag or veto keyword in the news, or a limit would be breached | Refuses, names the rule; withdraws a pending proposal if new information arrives before signature |

4. **Decision Log: "Who owns this decision?"** Every action, proposal and refusal with its rule, data, sources, owner and signer.

## Stack
- **Next.js + Tailwind** (App Router, route handlers deployed as Vercel functions)
- **MongoDB Atlas**: stocks, mandate, portfolio, proposals, decision log
- **You.com Search API**: live news with sources for each company
- **Cognee Cloud**: fund memory. Every decision is remembered; before proposing, the agent recalls relevant past decisions and mistakes, and the memo guards against repeating them
- **Gemini**: labels news (catalyst / red flag / noise) and writes proposal memos as structured JSON, with deterministic fallbacks
- **yfinance** (`scripts/ingest.py`): one-time data pull and clock scoring for 20 New York-headquartered companies

## Run it
```bash
cp .env.example .env.local          # fill in keys
pip install -r scripts/requirements.txt
python scripts/ingest.py --reseed   # pulls data, writes MongoDB
npm install && npm run dev
```
Without `MONGODB_URI` the app runs on clearly labelled sample data.

## Limitations
Paper portfolio only; no brokerage connection. Clock signals are simplified to the history yfinance provides (about 4 years annual, 5 quarters). The simulation panel forces market events for demos and is labelled as such.

Investment rules informed by conversations with industry practitioners.
