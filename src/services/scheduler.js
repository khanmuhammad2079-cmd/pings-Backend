const cron = require("node-cron");
const prisma = require("../config/prisma");
const { SOURCES } = require("../data/sources");
const { fetchFeed } = require("./rss");
const { rewriteHeadlines, classifyCategories } = require("./claude");

/**
 * Makes sure every configured RSS source has a matching row in the Source
 * table (id used as a stable natural key so re-runs don't duplicate rows).
 */
async function ensureSourcesSeeded() {
  for (const s of SOURCES) {
    await prisma.source.upsert({
      where: { url: s.url },
      update: { name: s.name, lang: s.lang, active: true },
      create: { name: s.name, url: s.url, lang: s.lang },
    });
  }
}

async function refreshNewsForLang(lang) {
  const sources = await prisma.source.findMany({ where: { lang, active: true } });

  const results = await Promise.allSettled(sources.map((s) => fetchFeed({ ...s })));
  let merged = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      merged = merged.concat(r.value.map((item) => ({ ...item, sourceDbId: sources[i].id })));
    } else {
      console.warn(`[news-refresh] failed to fetch ${sources[i].name}:`, r.reason?.message);
    }
  });

  if (merged.length === 0) return { lang, fetched: 0, stored: 0 };

  // Skip anything we've already stored (by link) before spending AI tokens on it.
  const links = merged.map((m) => m.link).filter(Boolean);
  const existing = await prisma.article.findMany({
    where: { link: { in: links } },
    select: { link: true },
  });
  const existingLinks = new Set(existing.map((e) => e.link));
  const fresh = merged.filter((m) => m.link && !existingLinks.has(m.link));

  if (fresh.length === 0) return { lang, fetched: merged.length, stored: 0 };

  const [rewritten, categories] = await Promise.all([
    rewriteHeadlines(fresh.map((f) => f.originalTitle), lang),
    classifyCategories(fresh.map((f) => ({ headline: f.originalTitle, summary: f.summary }))),
  ]);

  await prisma.$transaction(
    fresh.map((item, i) =>
      prisma.article.upsert({
        where: { link: item.link },
        update: {},
        create: {
          sourceId: item.sourceDbId,
          originalTitle: item.originalTitle,
          rewrittenTitle: rewritten[i] || item.originalTitle,
          summary: item.summary,
          link: item.link,
          imageUrl: item.imageUrl,
          category: categories[i] || "national",
          lang: item.lang,
          publishedAt: item.publishedAt,
        },
      })
    )
  );

  return { lang, fetched: merged.length, stored: fresh.length };
}

async function refreshAllNews() {
  await ensureSourcesSeeded();
  const en = await refreshNewsForLang("en");
  const bn = await refreshNewsForLang("bn");
  console.log(
    `[news-refresh] en: ${en.stored}/${en.fetched} new · bn: ${bn.stored}/${bn.fetched} new`
  );

  // Keep the table from growing forever — drop anything older than 14 days
  // that nobody has saved.
  const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  await prisma.article.deleteMany({
    where: { fetchedAt: { lt: cutoff }, savedBy: { none: {} } },
  });
}

function startScheduler() {
  const cronExpr = process.env.NEWS_REFRESH_CRON || "*/20 * * * *";
  // Run once at boot so the DB isn't empty while waiting for the first tick.
  refreshAllNews().catch((err) => console.error("[news-refresh] initial run failed:", err));
  cron.schedule(cronExpr, () => {
    refreshAllNews().catch((err) => console.error("[news-refresh] scheduled run failed:", err));
  });
  console.log(`[news-refresh] scheduled with cron "${cronExpr}"`);
}

module.exports = { startScheduler, refreshAllNews };
