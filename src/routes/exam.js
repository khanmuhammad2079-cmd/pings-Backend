const express = require("express");
const prisma = require("../config/prisma");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { generateMCQFromFacts } = require("../services/claude");

const router = express.Router();

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildVocabQuiz(pool, count) {
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
  return picked.map((q, i) => {
    const distractorPool = pool.filter((p) => p.id !== q.id);
    const distractors = shuffle(distractorPool).slice(0, 3).map((d) => d.meaning);
    const options = shuffle([
      { text: q.meaning, correct: true },
      ...distractors.map((d) => ({ text: d, correct: false })),
    ]);
    return { id: `vq-${i}`, question: `What does "${q.word}" mean?`, options };
  });
}

/**
 * GET /exam/quiz?type=vocab|gk&resource=open|saved&count=10&lang=en
 * "open" pulls from the shared word/fact banks; "saved" pulls only from the
 * signed-in user's bookmarks (GK facts get turned into questions live via
 * Claude, since saved GK is prose, not pre-authored MCQs).
 */
router.get("/quiz", optionalAuth, async (req, res) => {
  const { type, resource = "open", count = 10, lang = "en" } = req.query;
  const n = Math.min(Number(count) || 10, 25);

  if (type === "vocab") {
    let pool;
    if (resource === "saved") {
      if (!req.user) return res.status(401).json({ error: "Sign in to use saved-resource exams" });
      const saved = await prisma.savedVocab.findMany({
        where: { userId: req.user.id },
        include: { vocabWord: true },
      });
      pool = saved.map((s) => s.vocabWord);
    } else {
      pool = await prisma.vocabWord.findMany({ where: { lang: "en" } });
    }
    if (pool.length === 0) return res.json({ questions: [] });
    return res.json({ questions: buildVocabQuiz(pool, n) });
  }

  if (type === "gk") {
    if (resource === "saved") {
      if (!req.user) return res.status(401).json({ error: "Sign in to use saved-resource exams" });
      const saved = await prisma.savedGK.findMany({
        where: { userId: req.user.id },
        include: { gkFact: true },
      });
      const facts = shuffle(saved.map((s) => s.gkFact)).slice(0, n);
      if (facts.length === 0) return res.json({ questions: [] });
      const generated = await generateMCQFromFacts(facts, lang);
      return res.json({ questions: generated.map((q, i) => ({ id: `sgq-${i}`, ...q })) });
    }
    // "open" GK quiz — pull from a curated question bank table would be ideal;
    // for now we generate from the general fact bank the same way saved-GK does.
    const facts = shuffle(await prisma.gKFact.findMany({ where: { lang } })).slice(0, n);
    if (facts.length === 0) return res.json({ questions: [] });
    const generated = await generateMCQFromFacts(facts, lang);
    return res.json({ questions: generated.map((q, i) => ({ id: `gq-${i}`, ...q })) });
  }

  res.status(400).json({ error: "type must be 'vocab' or 'gk'" });
});

/** POST /exam/results — { type, source, score, total } */
router.post("/results", requireAuth, async (req, res) => {
  const { type, source = "open", score, total } = req.body;
  if (!type || score == null || total == null) {
    return res.status(400).json({ error: "type, score, and total are required" });
  }
  const result = await prisma.testResult.create({
    data: { userId: req.user.id, type, source, score, total },
  });
  res.status(201).json({ result });
});

/** GET /exam/history?type=vocab|gk */
router.get("/history", requireAuth, async (req, res) => {
  const { type } = req.query;
  const where = { userId: req.user.id };
  if (type) where.type = type;

  const results = await prisma.testResult.findMany({ where, orderBy: { createdAt: "desc" } });

  const pct = (r) => Math.round((r.score / r.total) * 100);
  const analysis = results.length
    ? {
        totalTests: results.length,
        averageScore: Math.round(results.reduce((sum, r) => sum + pct(r), 0) / results.length),
        bestScore: Math.max(...results.map(pct)),
      }
    : { totalTests: 0, averageScore: 0, bestScore: 0 };

  res.json({ results, analysis });
});

module.exports = router;
