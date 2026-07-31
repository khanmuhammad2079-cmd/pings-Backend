const express = require("express");
const prisma = require("../config/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const settings = await prisma.userSettings.upsert({
    where: { userId: req.user.id },
    update: {},
    create: { userId: req.user.id },
  });
  res.json({ settings });
});

const ALLOWED_FIELDS = [
  "language",
  "notificationsOn",
  "pausedUntil",
  "newsPreferences",
  "hdImages",
  "nightMode",
  "autoPlay",
  "textSize",
];

/** PATCH /settings — partial update, only recognized fields are applied. */
router.patch("/", async (req, res) => {
  const data = {};
  for (const key of ALLOWED_FIELDS) {
    if (key in req.body) data[key] = req.body[key];
  }
  if (data.pausedUntil) data.pausedUntil = new Date(data.pausedUntil);

  const settings = await prisma.userSettings.upsert({
    where: { userId: req.user.id },
    update: data,
    create: { userId: req.user.id, ...data },
  });
  res.json({ settings });
});

/** POST /settings/pause — { minutes } convenience endpoint for the duration chips. */
router.post("/pause", async (req, res) => {
  const { minutes } = req.body;
  if (!minutes || minutes <= 0) return res.status(400).json({ error: "minutes must be > 0" });
  const pausedUntil = new Date(Date.now() + minutes * 60 * 1000);
  const settings = await prisma.userSettings.upsert({
    where: { userId: req.user.id },
    update: { pausedUntil },
    create: { userId: req.user.id, pausedUntil },
  });
  res.json({ settings });
});

/** POST /settings/resume — cancels an active notification pause early. */
router.post("/resume", async (req, res) => {
  const settings = await prisma.userSettings.update({
    where: { userId: req.user.id },
    data: { pausedUntil: null },
  });
  res.json({ settings });
});

module.exports = router;
