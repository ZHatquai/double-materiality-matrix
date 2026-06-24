# Product Spec — Double Materiality Matrix (The Corporate)

## Overview
A single-view scatter plot that visualizes the double materiality assessment results for The Corporate. It plots 16 ESG topics on a Financial Materiality vs. Impact Materiality grid, classifies each topic into one of four materiality tiers via background zones, and color-codes each dot by E, S, or G category. Built for presenter-controlled use — deployed on Netlify and displayed to stakeholders on screen via a browser.

## Project Type
Single-view static scatter plot with two interactive toggle systems and an on-demand LLM explanation panel. Data is hardcoded. API key is server-side only.

## Build Status
Version 3 — premium "corporate report" visual refresh + SustainOS lead-magnet footer.
Thresholds raised (Highly Material 4.0/4.0, Material 3.5). Scores re-spread across all
four tiers to avoid clustering/overlap. Adds E/S/G toggle, stakeholder overlay, and LLM analysis layer.

## Audience & Access
Used by the presenter in a stakeholder meeting. The presenter opens the Netlify URL on their own machine and displays it on screen. No onboarding, external sharing, or mobile layout required.

---

## Functionality
1. On load, render a 1–5 scatter plot grid (Financial Materiality on X, Impact Materiality on Y).
2. Draw four background zones corresponding to materiality tiers. Each zone has a subtle fill and a tier name label printed inside it.
3. Plot 16 topic dots using their financial_score (X) and impact_score (Y).
4. Color each dot by ESG category: E = green, S = blue, G = orange.
5. Display the topic name as a text label adjacent to each dot — always visible, not on hover.
6. Show a header: "Double Materiality of The Corporate".
7. Show axis labels: "Financial Materiality" (X) and "Impact Materiality" (Y).
8. Show E/S/G category toggle buttons below the chart — clicking a button hides/shows all dots and labels for that category.
9. Show a stakeholder overlay toggle row — single-select (Investors, Customers, Employees, Suppliers). When one is active, plot that stakeholder's per-topic scores as lighter-colored dots with connecting lines to the aggregate dots.
10. E/S/G toggle state controls both layers: if a category is hidden, its stakeholder overlay dots and connecting lines also hide.
11. Show an "Explain this view" button below the controls. On click, call the Netlify Function, show a loading state, then render the LLM-generated explanation in a panel below the button.

---

## Screen & Content Structure

### Header
- Text: "Double Materiality of The Corporate"
- Positioned above the chart
- Font: 20px, semi-bold, dark grey

### Scatter Plot
- X-axis: Financial Materiality, scale 1.0 to 5.0
- Y-axis: Impact Materiality, scale 1.0 to 5.0
- Tick marks at: 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0
- Light grid lines at each tick for readability
- Background zones rendered first, dots and labels on top

### Background Zones
Four zones rendered as filled regions with low opacity (~0.15) and a tier name label inside each:

| Tier | Zone Boundary | Suggested Fill Color |
|------|--------------|----------------------|
| Not Material | Both X < 2.0 AND Y < 2.0 (bottom-left rectangle) | Light grey #9E9E9E |
| Watch List | Neither axis reaches 3.5, but not both below 2.0 (middle band) | Blue-grey #607D8B |
| Material | Either axis ≥ 3.5, but not both ≥ 4.0 (L-shaped region) | Amber #F57C00 |
| Highly Material | Both X ≥ 4.0 AND Y ≥ 4.0 (top-right rectangle) | Deep red #D32F2F |

**Rendering note:** The Material zone is L-shaped and cannot be drawn as a single rectangle. Recommended approach: render Material as the full region where either axis ≥ 3.5, then overdraw Highly Material on top. This avoids complex polygon math.

Zone labels: tier name only (e.g., "Highly Material"), positioned inside the zone at a location that does not overlap with dot clusters. Font: 11px, uppercase, semi-bold, same color as zone fill at full opacity.

### Topic Dots (Aggregate)
- Circle, radius 8px
- Color by category: E = #4CAF50 · S = #2196F3 · G = #FF9800
- Stroke: white, 1.5px
- Each dot has a topic name label always visible

### Stakeholder Overlay Dots
Rendered only when a stakeholder is active. Drawn below aggregate dots in render order so aggregate stays on top.

- Circle, radius 6px
- Lighter color by category: E = #81C784 · S = #64B5F6 · G = #FFB74D
- Stroke: white, 1px
- No labels — the connecting line links each overlay dot back to its labeled aggregate dot
- A thin dashed line (1px, same color as overlay dot, opacity 0.6) connects aggregate dot center to overlay dot center
- Skip drawing the line when overlay and aggregate share the exact same coordinate

### Topic Labels
- Font size: 11px, color: #333333
- Offset from dot center to avoid overlap with the dot itself
- Label collision is a known challenge with this dataset: all 16 topics cluster in the 3.0–4.6 range on both axes. Apply collision avoidance (D3 force simulation preferred; manual offset directions per label are acceptable). Abbreviate topic names only as a last resort.

### Controls Below Chart

#### Category Toggle Buttons (Row 1)
Three buttons, one per ESG category. Default: all active.

- Button labels: "Environmental (E)" · "Social (S)" · "Governance (G)"
- Active state: filled background in category color (E = #4CAF50 · S = #2196F3 · G = #FF9800), white text
- Inactive state: light grey background (#F5F5F5), grey text (#9E9E9E)

#### Stakeholder Overlay Toggle (Row 2)
Four buttons: Investors · Customers · Employees · Suppliers. Single-select radio behavior with deselect.

- Default: none active
- Active state: dark border (#333333), semi-bold text, light grey fill (#F0F0F0)
- Inactive state: standard grey border (#E0E0E0), regular weight, white fill
- Small left label: "Stakeholder View:" in 11px grey

#### Explain Button (Row 3)
A single full-width button below the stakeholder row.

- Label: "Explain this view"
- Default style: white background, dark grey border (#333333), dark grey text, 12px
- Hover: light grey fill (#F5F5F5)
- Loading state: button disabled, label changes to "Generating analysis..." with a simple CSS spinner inline
- The button is always clickable regardless of toggle state — it explains whatever is currently visible

### Explanation Panel
Positioned directly below the Explain button. Hidden on load, visible after first successful API call.

- Width: matches chart width
- Background: #FAFAFA, border: 1px solid #E0E0E0, border-radius: 4px, padding: 16px
- Text: 13px, line-height 1.6, color #333333
- A subtle stale-state indicator: when any toggle changes after an explanation has been generated, show a small grey banner at the top of the panel reading "View has changed — click Explain to refresh." This disappears once a new explanation is generated.
- Error state: single line of grey text — "Unable to generate analysis. Check your connection and try again."

---

## Logic

### Materiality Tier Classification
Applied in priority order — the first matching rule wins:

1. **Highly Material:** financial_score ≥ 4.0 AND impact_score ≥ 4.0
2. **Material:** financial_score ≥ 3.5 OR impact_score ≥ 3.5 (and not Highly Material)
3. **Not Material:** financial_score < 2.0 AND impact_score < 2.0
4. **Watch List:** everything else

**Note:** The current dataset is deliberately spread across all four tiers — roughly 3 Highly Material, 8 Material, 4 Watch List, and 1 Not Material — so no zone reads as empty and dots do not overlap.

### Category Toggle Logic
- Each category (E, S, G) has an active boolean, defaulting to true
- On toggle: flip the boolean, re-evaluate visibility of all dots, labels, overlay dots, and connecting lines for that category
- Also set a `viewChangedSinceExplain` flag to true if an explanation has already been rendered

### Stakeholder Overlay Logic
- `activeStakeholder` defaults to null
- Clicking active button: set to null, remove overlay
- Clicking inactive button: set to that group, render overlay
- Each overlay dot maps 1:1 to a topic by name
- Overlay dot visibility: visible only if `categoryActive[dot.category] === true`
- Also set `viewChangedSinceExplain` flag to true if an explanation has already been rendered

### Explain Button Logic
On click:
1. Disable the button, show loading label
2. Build the payload (see LLM Integration below)
3. POST to `/.netlify/functions/explain`
4. On success: render explanation text in panel, set `viewChangedSinceExplain = false`
5. On error: show error message in panel
6. Re-enable the button

---

## LLM Integration

### Architecture
```
index.html  →  POST /.netlify/functions/explain  →  api.anthropic.com/v1/messages
                        ↑
             ANTHROPIC_API_KEY from Netlify env var (never in client code)
```

### Frontend Payload
The frontend constructs and sends this JSON body:

```json
{
  "activeStakeholder": "suppliers" | null,
  "visibleCategories": ["E", "S", "G"],
  "topics": [ ...aggregate array... ],
  "stakeholderScores": { ...full stakeholderScores object... }
}
```

Send the full data objects — let the function do the prompt construction and delta computation.

### Netlify Function — explain.js
Location: `netlify/functions/explain.js`

Responsibilities:
1. Parse the incoming payload
2. Compute deltas between stakeholder scores and aggregate scores for visible topics (if activeStakeholder is not null)
3. Construct the prompt (see template below)
4. POST to `https://api.anthropic.com/v1/messages` using `process.env.ANTHROPIC_API_KEY`
5. Return the explanation text as a JSON response: `{ explanation: "..." }`

Model: `claude-haiku-4-5-20251001`
Max tokens: 400
Temperature: default

Error handling: return HTTP 500 with `{ error: "..." }` on any failure.

### Prompt Template

```
You are an ESG analyst presenting a Double Materiality Assessment to senior stakeholders at The Corporate.

The chart plots 16 ESG topics on Financial Materiality (X-axis) vs Impact Materiality (Y-axis), scored 1–5. Scores represent the average across four stakeholder groups: investors, customers, employees, and suppliers.

MATERIALITY ZONES:
- Highly Material: both axes ≥ 4.0
- Material: either axis ≥ 3.5 (but not both ≥ 4.0)
- Watch List: neither axis reaches 3.5
- Not Material: both axes < 2.0

CURRENTLY VISIBLE CATEGORIES: [comma-separated list of active E/S/G categories]

AGGREGATE SCORES (all visible topics):
[For each visible topic: "- [name] ([category]): Financial=[x], Impact=[x], Tier=[tier]"]

[IF activeStakeholder is not null:]
STAKEHOLDER OVERLAY: [stakeholder name]
The following shows how [stakeholder] scores differ from the aggregate for visible topics:
[For each visible topic: "- [name]: Financial [aggregate] → [stakeholder] ([delta with +/- sign]), Impact [aggregate] → [stakeholder] ([delta with +/- sign])"]
[Skip topics where both deltas are 0.0]

Provide a concise 2–3 paragraph explanation of what this view reveals. [IF stakeholder active: Focus on where [stakeholder] diverge most from the aggregate and what that implies for how they perceive material risk.] Use plain language suitable for a boardroom audience. Do not use bullet points or headers. Do not repeat the raw numbers already visible on the chart.
```

### CORS and Security
The Netlify function must set the following response header:
`Access-Control-Allow-Origin: *`

It must also handle preflight OPTIONS requests and return 200.

---

## Data Sources
| Element | Source | Format | Access |
|---------|--------|--------|--------|
| 16 ESG topics with aggregate scores | Materiality_aggregated_table.txt | CSV | Hardcoded |
| Per-stakeholder scores (64 rows) | Materility_score_16_Material_Topics_-_4_stakeholder_groups.txt | CSV | Hardcoded |
| LLM explanations | Anthropic API (claude-haiku-4-5-20251001) | API | Runtime via Netlify Function |

### Hardcoded Data — Aggregate (copy exactly)
```js
const topics = [
  { name: "GHG Emissions (Scopes 1, 2, 3)", category: "E", financial: 4.28, impact: 4.53 },
  { name: "Energy Management & Renewable Transition", category: "E", financial: 3.53, impact: 4.00 },
  { name: "Water Stewardship", category: "E", financial: 2.60, impact: 3.10 },
  { name: "Hazardous Materials & Chemical Management", category: "E", financial: 4.30, impact: 4.10 },
  { name: "Waste Generation & Circular Economy", category: "E", financial: 3.00, impact: 3.50 },
  { name: "Upstream Supply Chain Emissions (Scope 3 Cat. 1)", category: "E", financial: 3.80, impact: 4.28 },
  { name: "Air Quality & Process Emissions", category: "E", financial: 1.80, impact: 1.90 },
  { name: "Product End-of-Life & E-Waste", category: "E", financial: 2.87, impact: 3.90 },
  { name: "Occupational Health & Safety", category: "S", financial: 4.72, impact: 4.18 },
  { name: "Labor Rights & Working Conditions", category: "S", financial: 3.90, impact: 4.75 },
  { name: "Responsible Minerals Sourcing", category: "S", financial: 3.60, impact: 3.60 },
  { name: "Community Impact & Local Employment", category: "S", financial: 2.90, impact: 2.20 },
  { name: "Workforce Development & Skills", category: "S", financial: 3.40, impact: 2.78 },
  { name: "Diversity, Equity & Inclusion", category: "S", financial: 2.10, impact: 3.03 },
  { name: "ESG Governance & Board Accountability", category: "G", financial: 4.00, impact: 3.33 },
  { name: "Multi-Jurisdictional Regulatory Compliance & Ethics", category: "G", financial: 4.50, impact: 3.70 }
];
```

### Hardcoded Data — Per Stakeholder (copy exactly)
```js
const stakeholderScores = {
  investors: [
    { name: "GHG Emissions (Scopes 1, 2, 3)", category: "E", financial: 5.0, impact: 4.5 },
    { name: "Energy Management & Renewable Transition", category: "E", financial: 3.9, impact: 3.8 },
    { name: "Water Stewardship", category: "E", financial: 3.3, impact: 3.0 },
    { name: "Hazardous Materials & Chemical Management", category: "E", financial: 4.7, impact: 3.8 },
    { name: "Waste Generation & Circular Economy", category: "E", financial: 3.7, impact: 3.4 },
    { name: "Upstream Supply Chain Emissions (Scope 3 Cat. 1)", category: "E", financial: 4.3, impact: 4.1 },
    { name: "Air Quality & Process Emissions", category: "E", financial: 2.3, impact: 1.7 },
    { name: "Product End-of-Life & E-Waste", category: "E", financial: 3.6, impact: 3.7 },
    { name: "Occupational Health & Safety", category: "S", financial: 5.0, impact: 3.9 },
    { name: "Labor Rights & Working Conditions", category: "S", financial: 4.5, impact: 4.5 },
    { name: "Responsible Minerals Sourcing", category: "S", financial: 3.9, impact: 3.4 },
    { name: "Community Impact & Local Employment", category: "S", financial: 3.2, impact: 2.2 },
    { name: "Workforce Development & Skills", category: "S", financial: 3.8, impact: 2.6 },
    { name: "Diversity, Equity & Inclusion", category: "S", financial: 2.4, impact: 2.9 },
    { name: "ESG Governance & Board Accountability", category: "G", financial: 4.7, impact: 3.2 },
    { name: "Multi-Jurisdictional Regulatory Compliance & Ethics", category: "G", financial: 5.0, impact: 3.8 }
  ],
  customers: [
    { name: "GHG Emissions (Scopes 1, 2, 3)", category: "E", financial: 4.3, impact: 5.0 },
    { name: "Energy Management & Renewable Transition", category: "E", financial: 3.6, impact: 4.3 },
    { name: "Water Stewardship", category: "E", financial: 2.7, impact: 3.7 },
    { name: "Hazardous Materials & Chemical Management", category: "E", financial: 4.2, impact: 4.5 },
    { name: "Waste Generation & Circular Economy", category: "E", financial: 3.0, impact: 4.0 },
    { name: "Upstream Supply Chain Emissions (Scope 3 Cat. 1)", category: "E", financial: 3.8, impact: 4.9 },
    { name: "Air Quality & Process Emissions", category: "E", financial: 1.6, impact: 2.2 },
    { name: "Product End-of-Life & E-Waste", category: "E", financial: 3.0, impact: 4.7 },
    { name: "Occupational Health & Safety", category: "S", financial: 4.6, impact: 4.3 },
    { name: "Labor Rights & Working Conditions", category: "S", financial: 3.6, impact: 5.0 },
    { name: "Responsible Minerals Sourcing", category: "S", financial: 3.2, impact: 3.7 },
    { name: "Community Impact & Local Employment", category: "S", financial: 2.7, impact: 2.4 },
    { name: "Workforce Development & Skills", category: "S", financial: 3.3, impact: 3.1 },
    { name: "Diversity, Equity & Inclusion", category: "S", financial: 2.1, impact: 3.3 },
    { name: "ESG Governance & Board Accountability", category: "G", financial: 3.8, impact: 3.7 },
    { name: "Multi-Jurisdictional Regulatory Compliance & Ethics", category: "G", financial: 4.5, impact: 4.0 }
  ],
  employees: [
    { name: "GHG Emissions (Scopes 1, 2, 3)", category: "E", financial: 3.8, impact: 4.0 },
    { name: "Energy Management & Renewable Transition", category: "E", financial: 2.8, impact: 3.6 },
    { name: "Water Stewardship", category: "E", financial: 2.0, impact: 2.6 },
    { name: "Hazardous Materials & Chemical Management", category: "E", financial: 4.3, impact: 4.1 },
    { name: "Waste Generation & Circular Economy", category: "E", financial: 2.4, impact: 3.1 },
    { name: "Upstream Supply Chain Emissions (Scope 3 Cat. 1)", category: "E", financial: 2.9, impact: 3.8 },
    { name: "Air Quality & Process Emissions", category: "E", financial: 1.9, impact: 1.8 },
    { name: "Product End-of-Life & E-Waste", category: "E", financial: 2.3, impact: 3.2 },
    { name: "Occupational Health & Safety", category: "S", financial: 5.0, impact: 4.7 },
    { name: "Labor Rights & Working Conditions", category: "S", financial: 4.1, impact: 5.0 },
    { name: "Responsible Minerals Sourcing", category: "S", financial: 3.5, impact: 3.7 },
    { name: "Community Impact & Local Employment", category: "S", financial: 3.3, impact: 2.4 },
    { name: "Workforce Development & Skills", category: "S", financial: 3.7, impact: 3.1 },
    { name: "Diversity, Equity & Inclusion", category: "S", financial: 2.2, impact: 3.3 },
    { name: "ESG Governance & Board Accountability", category: "G", financial: 3.7, impact: 3.1 },
    { name: "Multi-Jurisdictional Regulatory Compliance & Ethics", category: "G", financial: 4.2, impact: 3.4 }
  ],
  suppliers: [
    { name: "GHG Emissions (Scopes 1, 2, 3)", category: "E", financial: 4.0, impact: 4.6 },
    { name: "Energy Management & Renewable Transition", category: "E", financial: 3.8, impact: 4.3 },
    { name: "Water Stewardship", category: "E", financial: 2.4, impact: 3.1 },
    { name: "Hazardous Materials & Chemical Management", category: "E", financial: 4.0, impact: 4.0 },
    { name: "Waste Generation & Circular Economy", category: "E", financial: 2.9, impact: 3.5 },
    { name: "Upstream Supply Chain Emissions (Scope 3 Cat. 1)", category: "E", financial: 4.2, impact: 4.3 },
    { name: "Air Quality & Process Emissions", category: "E", financial: 1.4, impact: 1.9 },
    { name: "Product End-of-Life & E-Waste", category: "E", financial: 2.6, impact: 4.0 },
    { name: "Occupational Health & Safety", category: "S", financial: 4.3, impact: 3.8 },
    { name: "Labor Rights & Working Conditions", category: "S", financial: 3.4, impact: 4.5 },
    { name: "Responsible Minerals Sourcing", category: "S", financial: 3.8, impact: 3.6 },
    { name: "Community Impact & Local Employment", category: "S", financial: 2.4, impact: 1.8 },
    { name: "Workforce Development & Skills", category: "S", financial: 2.8, impact: 2.3 },
    { name: "Diversity, Equity & Inclusion", category: "S", financial: 1.7, impact: 2.6 },
    { name: "ESG Governance & Board Accountability", category: "G", financial: 3.8, impact: 3.3 },
    { name: "Multi-Jurisdictional Regulatory Compliance & Ethics", category: "G", financial: 4.3, impact: 3.6 }
  ]
};
```

---

## Brand & Visual Direction
Two distinct brand zones (see CLAUDE.md → Brand for the canonical values):

**Corporate report (top card)** — premium executive look:
- Page shell: deep navy gradient (#0b2236 → #081a2b)
- Report surface: white card, 20px radius, soft elevation shadow
- Header band: navy gradient with a teal→green accent rule, white title + lede
- Font: Inter (300–800); chart border #E0E0E0, grid lines #F0F0F0
- Chrome (cards/buttons/panel) may use gradients, shadows, hover lifts —
  the chart data layer (dots, zones, gridlines, labels) stays clean.

**SustainOS lead magnet (bottom section)** — deliberately off-brand from the
report: fresh green gradient (#12b886 → #0ca596 → #0b8fb0), bold/catchy copy,
white "Join the AI Lab" CTA (placeholder href — wire to the real cohort URL).

**Immutable (data encoding):** aggregate dots E #4CAF50 · S #2196F3 · G #FF9800;
overlay dots E #81C784 · S #64B5F6 · G #FFB74D.

### Color Reference
| Purpose | Hex |
|---------|-----|
| E aggregate dot | #4CAF50 |
| S aggregate dot | #2196F3 |
| G aggregate dot | #FF9800 |
| E overlay dot + line | #81C784 |
| S overlay dot + line | #64B5F6 |
| G overlay dot + line | #FFB74D |

---

## Stack
- **Frontend:** Single-file HTML — HTML + CSS + JavaScript inline, no build step
- **Charting:** D3.js v7 via CDN (`https://cdn.jsdelivr.net/npm/d3@7`)
- **Serverless function:** Netlify Functions (Node.js) — one function: `explain.js`
- **Deployment:** Netlify (required for serverless function and env var)
- **LLM:** Anthropic API, model `claude-haiku-4-5-20251001`

---

## API & Credentials
| Credential | Where stored | Never in |
|------------|-------------|----------|
| ANTHROPIC_API_KEY | Netlify environment variables | index.html, any client-side code, git |

Set via: Netlify dashboard → Site settings → Environment variables

---

## File Structure
```
double-materiality-matrix/
  index.html                       ← entire frontend: HTML + CSS + D3 chart logic
  netlify.toml                     ← build config, functions directory declaration
  netlify/
    functions/
      explain.js                   ← API proxy: receives payload, calls Anthropic, returns explanation
  docs/
    product-spec.md
```

### netlify.toml (minimum viable)
```toml
[build]
  functions = "netlify/functions"

[functions]
  node_bundler = "esbuild"
```

---

## Out of Scope — Phase 3
- Filtering by materiality tier
- Editable scores or manual data entry
- Export to PNG or PDF
- Hover tooltips
- Responsive or mobile layout
- Any backend beyond the single Netlify Function
- Multi-select stakeholder overlay
- Streaming LLM responses (return full text in one response)
- Conversation history or follow-up questions

---

## Open Questions for Claude Code
1. **Label collision:** All 16 topic labels cluster in the 3.0–4.6 range on both axes. Apply D3 force simulation or manual offset directions. Abbreviate only as last resort.
2. **Material zone shape:** Render full ≥3.0 band first, overdraw Highly Material rectangle on top. Do not draw the L-shape as a single polygon.
3. **Canvas size:** Minimum 800×700px SVG. Chart width fills viewport at 1280px.
4. **Connecting line zero-length edge case:** Skip drawing when overlay and aggregate share the exact same coordinate.
5. **Render order:** Connecting lines → overlay dots → aggregate dots → labels.
6. **Stale explanation indicator:** Set a `viewChangedSinceExplain` flag on any toggle change after an explanation has been rendered. Show the banner. Clear it on next successful explain call.
7. **Local development:** Use `netlify dev` to test the function locally before deploying. The function will be available at `http://localhost:8888/.netlify/functions/explain`.
