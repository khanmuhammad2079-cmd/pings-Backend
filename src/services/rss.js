const Parser = require("rss-parser");

const parser = new Parser({
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["media:thumbnail", "mediaThumbnail"],
    ],
  },
  timeout: 15000,
});

function extractImage(item) {
  if (item.mediaThumbnail && item.mediaThumbnail.$ && item.mediaThumbnail.$.url) {
    return item.mediaThumbnail.$.url;
  }
  if (Array.isArray(item.mediaContent) && item.mediaContent[0]?.$?.url) {
    return item.mediaContent[0].$.url;
  }
  if (item.enclosure && item.enclosure.url && (item.enclosure.type || "").includes("image")) {
    return item.enclosure.url;
  }
  const desc = item.contentSnippet || item.content || "";
  const match = (item.content || "").match(/<img[^>]+src=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

function wordTruncate(text, n) {
  const words = (text || "").trim().split(/\s+/);
  if (words.length <= n) return text.trim();
  return words.slice(0, n).join(" ") + "…";
}

function stripHtml(html) {
  return (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Fetches and parses a single RSS feed, returning a normalized list of items.
 * Throws on network/parse failure — callers should catch per-source so one
 * broken feed doesn't take down the whole refresh job.
 */
async function fetchFeed(source) {
  const feed = await parser.parseURL(source.url);
  return (feed.items || []).slice(0, 12).map((item) => {
    const summaryRaw = stripHtml(item.contentSnippet || item.content || "");
    return {
      sourceId: source.id,
      lang: source.lang,
      originalTitle: (item.title || "").trim(),
      summary: wordTruncate(summaryRaw || item.title || "", 60),
      link: item.link,
      imageUrl: extractImage(item),
      publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
    };
  });
}

module.exports = { fetchFeed };
