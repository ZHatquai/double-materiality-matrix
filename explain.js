// Netlify Function: explain.js
// API proxy — receives the current chart view, builds an analyst prompt,
// calls the Anthropic API, and returns the explanation text.
// ANTHROPIC_API_KEY is read from the environment; it never reaches the client.

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-haiku-4-5-20251001";
const MAX_TOKENS = 400;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

// Materiality tier — strict priority order: Highly Material wins first.
function tierOf(financial, impact) {
  if (financial >= 3.5 && impact >= 3.5) return "Highly Material";
  if (financial >= 3.0 || impact >= 3.0) return "Material";
  if (financial < 2.0 && impact < 2.0) return "Not Material";
  return "Watch List";
}

const f2 = n => Number(n).toFixed(2);
const signed = n => (n >= 0 ? "+" : "") + Number(n).toFixed(2);

function buildPrompt(payload) {
  const { activeStakeholder, visibleCategories, topics, stakeholderScores } = payload;
  const cats = Array.isArray(visibleCategories) && visibleCategories.length
    ? visibleCategories
    : ["E", "S", "G"];

  const visible = (topics || []).filter(t => cats.includes(t.category));

  const aggLines = visible.map(t =>
    `- ${t.name} (${t.category}): Financial=${f2(t.financial)}, Impact=${f2(t.impact)}, Tier=${tierOf(t.financial, t.impact)}`
  ).join("\n");

  let overlayBlock = "";
  if (activeStakeholder && stakeholderScores && stakeholderScores[activeStakeholder]) {
    const byName = new Map(stakeholderScores[activeStakeholder].map(s => [s.name, s]));
    const lines = [];
    for (const t of visible) {
      const s = byName.get(t.name);
      if (!s) continue;
      const df = Number((s.financial - t.financial).toFixed(2));
      const di = Number((s.impact - t.impact).toFixed(2));
      if (df === 0 && di === 0) continue; // skip topics with no divergence
      lines.push(
        `- ${t.name}: Financial ${f2(t.financial)} → ${f2(s.financial)} (${signed(df)}), ` +
        `Impact ${f2(t.impact)} → ${f2(s.impact)} (${signed(di)})`
      );
    }
    overlayBlock =
      `\n\nSTAKEHOLDER OVERLAY: ${activeStakeholder}\n` +
      `The following shows how ${activeStakeholder} scores differ from the aggregate for visible topics:\n` +
      lines.join("\n");
  }

  const focus = activeStakeholder
    ? ` Focus on where ${activeStakeholder} diverge most from the aggregate and what that implies for how they perceive material risk.`
    : "";

  return `You are an ESG analyst presenting a Double Materiality Assessment to senior stakeholders at The Corporate.

The chart plots 16 ESG topics on Financial Materiality (X-axis) vs Impact Materiality (Y-axis), scored 1–5. Scores represent the average across four stakeholder groups: investors, customers, employees, and suppliers.

MATERIALITY ZONES:
- Highly Material: both axes ≥ 3.5
- Material: either axis ≥ 3.0 (but not both ≥ 3.5)
- Watch List: neither axis reaches 3.0
- Not Material: both axes < 2.0

CURRENTLY VISIBLE CATEGORIES: ${cats.join(", ")}

AGGREGATE SCORES (all visible topics):
${aggLines}${overlayBlock}

Provide a concise 2–3 paragraph explanation of what this view reveals.${focus} Use plain language suitable for a boardroom audience. Do not use bullet points or headers. Do not repeat the raw numbers already visible on the chart.`;
}

exports.handler = async (event) => {
  // CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers: CORS, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: CORS, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: "Missing ANTHROPIC_API_KEY" }) };
    }

    const payload = JSON.parse(event.body || "{}");
    const prompt = buildPrompt(payload);

    const res = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        messages: [{ role: "user", content: prompt }]
      })
    });

    if (!res.ok) {
      const detail = await res.text();
      return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: "Anthropic API error", detail }) };
    }

    const data = await res.json();
    const explanation = (data.content || []).map(b => b.text || "").join("").trim();
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ explanation }) };
  } catch (err) {
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: err.message || "Server error" }) };
  }
};
