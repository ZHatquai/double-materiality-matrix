# Double Materiality Matrix — The Corporate

## What This Is
A single-file HTML tool that renders a D3.js scatter plot of 16 ESG topics on a
Financial vs. Impact Materiality grid. Used by a presenter to display double materiality
assessment results to stakeholders on screen. Deployed on Netlify — requires internet
at presentation time.

Three interactive features:
- E/S/G category toggle buttons — show/hide dots and labels by category
- Stakeholder overlay toggle — plot one stakeholder group's scores as a lighter layer with connecting lines to aggregate dots
- LLM explanation panel — on-demand analysis via Netlify Function calling the Anthropic API

## Commands
```
netlify dev        # local development (runs function + frontend together at localhost:8888)
open index.html    # frontend-only preview — LLM button will fail without netlify dev
```

## Tech Stack
Single-file HTML · CSS + JavaScript inline · D3.js v7 via CDN (cdn.jsdelivr.net)
Netlify Functions (Node.js) · Anthropic API (claude-haiku-4-5-20251001)
No npm on frontend · No framework · No build step for HTML

## Project Structure
```
double-materiality-matrix/
  index.html                  ← entire frontend: HTML + CSS + D3 chart logic inline
  netlify.toml                ← functions directory declaration
  netlify/
    functions/
      explain.js              ← API proxy: receives payload, calls Anthropic, returns explanation
  docs/
    product-spec.md           ← full spec: zones, data arrays, toggle logic, LLM integration
```

## Environment Variables
| Variable | Where | Purpose |
|----------|-------|---------|
| ANTHROPIC_API_KEY | Netlify dashboard → Site settings → Environment variables | Anthropic API authentication |

Never put the API key in index.html or explain.js as a hardcoded string.
For local dev: create a `.env` file at project root with `ANTHROPIC_API_KEY=your_key_here` — Netlify CLI reads it automatically.

## Brand
No external brand file. All visual values are fixed below — do not deviate.

Hard rules — never override:
- Background: #FFFFFF · Text: #333333 · Font: Inter, -apple-system, system sans-serif
- Chart border: #E0E0E0 · Grid lines: #F0F0F0
- Aggregate dot colors: E = #4CAF50 · S = #2196F3 · G = #FF9800
- Overlay dot colors: E = #81C784 · S = #64B5F6 · G = #FFB74D
- No decorative elements, animations, or shadows — presentation-ready only

## Data
Two hardcoded const arrays in the script block. Do not alter any scores.

- `topics` — 16 aggregate scores (financial + impact per topic)
- `stakeholderScores` — object with four keys (investors, customers, employees, suppliers), each holding 16 per-topic scores

Full arrays in docs/product-spec.md — copy exactly.

## Reference Docs
Read before building:
- `docs/product-spec.md` — zone definitions, materiality tier logic, full data arrays,
  label collision strategy, toggle UI spec, overlay rendering rules, LLM integration spec,
  prompt template, color reference, file structure

## Business Rules
- Materiality tier classification uses strict priority order: Highly Material checked
  first, then Material, then Not Material, then Watch List
- Material zone rendered as full ≥3.0 band first; Highly Material (both axes ≥3.5)
  overdrawn on top — never draw the L-shape as a single polygon
- All 16 topic labels always visible — never on hover — apply collision avoidance
  before finalising (D3 force simulation preferred; manual offset directions acceptable)
- SVG minimum 800×700px — chart width fills viewport at 1280px screen width
- Abbreviate topic names only as a last resort for collision resolution
- E/S/G toggle controls both the aggregate layer and the overlay layer — toggling off a
  category hides its aggregate dots, labels, overlay dots, and connecting lines
- Stakeholder overlay is single-select: only one stakeholder active at a time; clicking
  the active button deactivates it; clicking another switches to it
- Render order inside SVG: connecting lines → overlay dots → aggregate dots → labels
- Skip drawing a connecting line when overlay dot and aggregate dot share the exact same coordinate
- LLM calls fire on-demand only — never auto-trigger on toggle changes
- ANTHROPIC_API_KEY must never appear in client-side code — always via Netlify env var
- explain.js must handle CORS: set Access-Control-Allow-Origin header and handle OPTIONS preflight
- When any toggle changes after an explanation has been rendered, show the stale-state
  banner ("View has changed — click Explain to refresh") until the next successful explain call

## Out of Scope — Do Not Build
- Filtering by materiality tier
- Editable scores or manual data entry
- Export to PNG or PDF
- Hover tooltips
- Responsive or mobile layout
- Multi-select stakeholder overlay
- Streaming LLM responses
- Conversation history or follow-up questions to the LLM
