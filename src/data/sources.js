// Keep these in sync with the frontend's SOURCES / TOPIC_CATEGORIES lists.

const SOURCES = [
  { id: "dailystar", name: "The Daily Star", url: "https://www.thedailystar.net/frontpage/rss.xml", lang: "en" },
  { id: "newage", name: "New Age", url: "https://www.newagebd.net/rss", lang: "en" },
  { id: "dhakatribune", name: "Dhaka Tribune", url: "https://www.dhakatribune.com/feed", lang: "en" },
  { id: "tbsnews", name: "The Business Standard", url: "https://www.tbsnews.net/rss.xml", lang: "en" },
  { id: "prothomalo", name: "Prothom Alo", url: "https://www.prothomalo.com/feed/", lang: "bn" },
  { id: "jugantor", name: "Jugantor", url: "https://www.jugantor.com/rss.xml", lang: "bn" },
  { id: "kalerkantho", name: "Kaler Kantho", url: "https://www.kalerkantho.com/rss.xml", lang: "bn" },
  { id: "banglanews24", name: "Banglanews24", url: "https://www.banglanews24.com/rss/rss.xml", lang: "bn" },
  { id: "jagonews24", name: "Jago News 24", url: "https://www.jagonews24.com/rss/rss.xml", lang: "bn" },
  { id: "samakal", name: "Samakal", url: "https://samakal.com/rss.xml", lang: "bn" },
];

// Must match TOPIC_CATEGORIES ids on the frontend (minus "all").
const CATEGORY_IDS = [
  "national",
  "politics",
  "business",
  "sports",
  "entertainment",
  "lifestyle",
  "technology",
  "science",
  "travel",
  "education",
  "job",
  "editorial",
  "world",
];

module.exports = { SOURCES, CATEGORY_IDS };
