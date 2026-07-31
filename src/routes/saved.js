const express = require("express");
const prisma = require("../config/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth); // everything here requires a signed-in user

// ---------- Saved News ----------

router.get("/news", async (req, res) => {
  const saved = await prisma.savedNews.findMany({
    where: { userId: req.user.id },
    include: { article: true },
    orderBy: { savedAt: "desc" },
  });
  res.json({
    items: saved.map((s) => ({
      id: s.article.id,
      headline: s.article.rewrittenTitle || s.article.originalTitle,
      link: s.article.link,
      image: s.article.imageUrl,
      time: s.article.publishedAt,
    })),
  });
});

/** POST /saved/news/:articleId — toggle save on/off. */
router.post("/news/:articleId", async (req, res) => {
  const { articleId } = req.params;
  const existing = await prisma.savedNews.findUnique({
    where: { userId_articleId: { userId: req.user.id, articleId } },
  });
  if (existing) {
    await prisma.savedNews.delete({ where: { id: existing.id } });
    return res.json({ saved: false });
  }
  await prisma.savedNews.create({ data: { userId: req.user.id, articleId } });
  res.json({ saved: true });
});

// ---------- Saved Vocabulary ----------

router.get("/vocabulary", async (req, res) => {
  const saved = await prisma.savedVocab.findMany({
    where: { userId: req.user.id },
    include: { vocabWord: true },
    orderBy: { savedAt: "desc" },
  });
  res.json({ items: saved.map((s) => s.vocabWord) });
});

router.post("/vocabulary/:vocabWordId", async (req, res) => {
  const { vocabWordId } = req.params;
  const existing = await prisma.savedVocab.findUnique({
    where: { userId_vocabWordId: { userId: req.user.id, vocabWordId } },
  });
  if (existing) {
    await prisma.savedVocab.delete({ where: { id: existing.id } });
    return res.json({ saved: false });
  }
  await prisma.savedVocab.create({ data: { userId: req.user.id, vocabWordId } });
  res.json({ saved: true });
});

// ---------- Saved GK ----------

router.get("/gk", async (req, res) => {
  const saved = await prisma.savedGK.findMany({
    where: { userId: req.user.id },
    include: { gkFact: true },
    orderBy: { savedAt: "desc" },
  });
  res.json({ items: saved.map((s) => s.gkFact) });
});

router.post("/gk/:gkFactId", async (req, res) => {
  const { gkFactId } = req.params;
  const existing = await prisma.savedGK.findUnique({
    where: { userId_gkFactId: { userId: req.user.id, gkFactId } },
  });
  if (existing) {
    await prisma.savedGK.delete({ where: { id: existing.id } });
    return res.json({ saved: false });
  }
  await prisma.savedGK.create({ data: { userId: req.user.id, gkFactId } });
  res.json({ saved: true });
});

// ---------- Customise Folders ----------

router.get("/folders", async (req, res) => {
  const folders = await prisma.folder.findMany({
    where: { userId: req.user.id },
    include: { items: true },
    orderBy: { createdAt: "asc" },
  });
  res.json({ folders });
});

router.post("/folders", async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: "Folder name is required" });
  const folder = await prisma.folder.create({ data: { userId: req.user.id, name: name.trim() } });
  res.status(201).json({ folder });
});

router.delete("/folders/:folderId", async (req, res) => {
  const folder = await prisma.folder.findFirst({
    where: { id: req.params.folderId, userId: req.user.id },
  });
  if (!folder) return res.status(404).json({ error: "Folder not found" });
  await prisma.folder.delete({ where: { id: folder.id } });
  res.json({ deleted: true });
});

/** POST /saved/folders/:folderId/items — used by the long-press "save to folder" flow. */
router.post("/folders/:folderId/items", async (req, res) => {
  const { folderId } = req.params;
  const { type, title, subtitle, link, image } = req.body;

  const folder = await prisma.folder.findFirst({ where: { id: folderId, userId: req.user.id } });
  if (!folder) return res.status(404).json({ error: "Folder not found" });

  const item = await prisma.folderItem.create({
    data: { folderId, type: type || "other", title, subtitle, link, image },
  });
  res.status(201).json({ item });
});

router.delete("/folders/:folderId/items/:itemId", async (req, res) => {
  const { folderId, itemId } = req.params;
  const folder = await prisma.folder.findFirst({ where: { id: folderId, userId: req.user.id } });
  if (!folder) return res.status(404).json({ error: "Folder not found" });
  await prisma.folderItem.delete({ where: { id: itemId } });
  res.json({ deleted: true });
});

module.exports = router;
