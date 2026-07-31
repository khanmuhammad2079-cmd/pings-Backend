const express = require("express");
const prisma = require("../config/prisma");

const router = express.Router();

const CATEGORY_WEIGHT = {
  national: 3,
  politics: 3,
  sports: 2.5,
  world: 2.5,
  business: 2,
  entertainment: 2,
  technology: 1.5,
};

/**
 * GET /news?lang=en&category=politics&search=flood&limit=30
 * The main My Feed endpoint. All params optional.
 */
router.get("/", async (req, res) => {
  const { lang = "en", category, search, limit = 30 } = req.query;

  const where = { lang };
  if (category && category !== "all") where.category = category;
  if (search) {
    where.OR = [
      { rewrittenTitle: { contains: search, mode: "insensitive" } },
      { originalTitle: { contains: search, mode: "insensitive" } },
      { summary: { contains: search, mode: "insensitive" } },
    ];
  }

  const articles = await prisma.article.findMany({
    where,
    orderBy: { publishedAt: "desc" },
    take: Math.min(Number(limit) || 30, 100),
    include: { source: { select: { name: true } } },
  });

  res.json({ items: articles.map(serializeArticle) });
});

/** GET /news/trending?lang=en — ranked by recency + category weight. */
router.get("/trending", async (req, res) => {
  const { lang = "en", limit = 15 } = req.query;

  const articles = await prisma.article.findMany({
    where: { lang },
    orderBy: { publishedAt: "desc" },
    take: 150, // pull a decent pool, then rank in-memory
  });

  const now = Date.now();
  const ranked = articles
    .map((a) => {
      const ageHours = a.publishedAt ? Math.max(0.5, (now - a.publishedAt.getTime()) / 3600000) : 6;
      const score = (1 / ageHours) * (CATEGORY_WEIGHT[a.category] || 1);
      return { ...a, _score: score };
    })
    .sort((a, b) => b._score - a._score)
    .slice(0, Number(limit) || 15);

  res.json({ items: ranked.map(serializeArticle) });
});

/** GET /news/timeline?lang=en&days=7 — one story per day for the Timelines tab. */
router.get("/timeline", async (req, res) => {
  const { lang = "en", days = 7 } = req.query;
  const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);

  const articles = await prisma.article.findMany({
    where: { lang, publishedAt: { gte: since } },
    orderBy: { publishedAt: "desc" },
  });

  const byDay = new Map();
  for (const a of articles) {
    if (!a.publishedAt) continue;
    const key = a.publishedAt.toISOString().slice(0, 10);
    if (!byDay.has(key)) byDay.set(key, a); // first (= most recent) article of that day
  }

  res.json({
    items: Array.from(byDay.entries()).map(([date, article]) => ({
      date,
      ...serializeArticle(article),
    })),
  });
});

/** GET /news/topic?lang=en&keywords=flood,monsoon — for Trending-Topic drill-downs (e.g. FIFA, Monsoon Flood). */
router.get("/topic", async (req, res) => {
  const { lang = "en", keywords = "" } = req.query;
  const terms = keywords.split(",").map((k) => k.trim()).filter(Boolean);
  if (terms.length === 0) return res.json({ items: [] });

  const articles = await prisma.article.findMany({
    where: {
      lang,
      OR: terms.flatMap((term) => [
        { rewrittenTitle: { contains: term, mode: "insensitive" } },
        { summary: { contains: term, mode: "insensitive" } },
      ]),
    },
    orderBy: { publishedAt: "desc" },
    take: 40,
  });

  res.json({ items: articles.map(serializeArticle) });
});

/** GET /news/:id — single article, e.g. for deep links from notifications. */
router.get("/:id", async (req, res) => {
  const article = await prisma.article.findUnique({ where: { id: req.params.id } });
  if (!article) return res.status(404).json({ error: "Not found" });
  res.json({ item: serializeArticle(article) });
});

function serializeArticle(a) {
  return {
    id: a.id,
    headline: a.rewrittenTitle || a.originalTitle,
    summary: a.summary,
    link: a.link,
    image: a.imageUrl,
    category: a.category,
    lang: a.lang,
    publishedAt: a.publishedAt,
  };
}

module.exports = router;
