const { CATEGORY_IDS } = require("../data/sources");

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

async function callClaude(prompt, maxTokens = 1000) {
  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) {
    throw new Error(`Claude API error: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return (data.content || []).map((c) => c.text || "").join("");
}

function parseJsonLoose(raw) {
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

/**
 * Rewrites a batch of headlines in the article's own language, keeping facts
 * intact. Batches of 8 keep each call comfortably within the token budget.
 */
async function rewriteHeadlines(headlines, lang) {
  if (headlines.length === 0) return [];
  const langName = lang === "bn" ? "Bengali" : "English";
  const chunks = [];
  for (let i = 0; i < headlines.length; i += 8) chunks.push(headlines.slice(i, i + 8));

  const results = await Promise.all(
    chunks.map(async (chunk) => {
      const prompt =
        `You will get a JSON array of ${chunk.length} news headlines in ${langName}. ` +
        `Rewrite each one in different wording and sentence structure than the original — a fresh, editorially clean phrasing — ` +
        `while keeping the exact same facts, names, numbers, and meaning. Do not add opinion or speculation, do not sensationalize, ` +
        `and do not contradict the source. Keep each rewritten headline roughly the same length as the original and in ${langName}. ` +
        `Respond with ONLY a JSON array of ${chunk.length} strings, same order, no other text, no markdown fences.\n\n` +
        JSON.stringify(chunk);
      try {
        const raw = await callClaude(prompt, 1000);
        const parsed = parseJsonLoose(raw);
        if (Array.isArray(parsed) && parsed.length === chunk.length) return parsed;
        return chunk;
      } catch {
        return chunk; // fall back to the original headlines if the rewrite call fails
      }
    })
  );
  return results.flat();
}

/**
 * Classifies a batch of {headline, summary} pairs into one of CATEGORY_IDS.
 */
async function classifyCategories(stories) {
  if (stories.length === 0) return [];
  const chunks = [];
  for (let i = 0; i < stories.length; i += 8) chunks.push(stories.slice(i, i + 8));

  const results = await Promise.all(
    chunks.map(async (chunk) => {
      const prompt =
        `Classify each of these ${chunk.length} news items into exactly ONE category from this fixed list of ids: ` +
        `${JSON.stringify(CATEGORY_IDS)}. Each item is given as "headline — summary". ` +
        `Respond with ONLY a JSON array of ${chunk.length} strings, each exactly matching one id from the list above, ` +
        `same order as the items, no other text.\n\n` +
        JSON.stringify(chunk.map((s) => `${s.headline} — ${s.summary}`));
      try {
        const raw = await callClaude(prompt, 1000);
        const parsed = parseJsonLoose(raw);
        if (Array.isArray(parsed) && parsed.length === chunk.length) {
          return parsed.map((id) => (CATEGORY_IDS.includes(id) ? id : "national"));
        }
        return chunk.map(() => "national");
      } catch {
        return chunk.map(() => "national");
      }
    })
  );
  return results.flat();
}

/**
 * Turns a batch of GK facts (prose statements) into multiple-choice questions,
 * used for the "Exam on Saved Resources > GK" feature on the frontend.
 */
async function generateMCQFromFacts(facts, lang) {
  if (facts.length === 0) return [];
  const langName = lang === "bn" ? "Bengali" : "English";
  const prompt =
    `Create a multiple-choice quiz in ${langName} from these ${facts.length} general-knowledge facts. ` +
    `For each fact, write ONE clear question whose answer is a key detail from that fact, plus 4 answer options ` +
    `(1 correct option matching the fact, 3 plausible but incorrect distractors), all in ${langName}, options in random order. ` +
    `Respond with ONLY a JSON array of ${facts.length} objects shaped like ` +
    `{"question": "...", "options": ["...","...","...","..."], "correct": 0} where "correct" is the 0-3 index of the ` +
    `correct option. No other text, no markdown fences.\n\nFacts:\n` +
    JSON.stringify(facts.map((f) => f.text));

  try {
    const raw = await callClaude(prompt, 1500);
    const parsed = parseJsonLoose(raw);
    if (!Array.isArray(parsed) || parsed.length !== facts.length) return [];
    return parsed
      .map((p) => ({
        question: p.question,
        options: (p.options || []).map((text, idx) => ({ text, correct: idx === p.correct })),
      }))
      .filter((q) => q.options.length === 4 && q.options.some((o) => o.correct));
  } catch {
    return [];
  }
}

module.exports = { rewriteHeadlines, classifyCategories, generateMCQFromFacts };
