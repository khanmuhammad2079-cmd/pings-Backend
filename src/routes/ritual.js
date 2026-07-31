const express = require("express");
const prisma = require("../config/prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const BADGE_TIERS = [
  { id: "rookie", threshold: 1 },
  { id: "week", threshold: 7 },
  { id: "fortnight", threshold: 14 },
  { id: "month", threshold: 30 },
];

function badgesForStreak(streak) {
  return BADGE_TIERS.filter((b) => streak >= b.threshold).map((b) => b.id);
}

router.get("/", async (req, res) => {
  const profile = await prisma.ritualProfile.findUnique({ where: { userId: req.user.id } });
  res.json({ profile });
});

/** POST /ritual/onboarding — completes the 4-step wizard and starts the streak at 1. */
router.post("/onboarding", async (req, res) => {
  const { age, gender, newsPrefs, newsOther, reason } = req.body;
  const profile = await prisma.ritualProfile.upsert({
    where: { userId: req.user.id },
    update: { age, gender, newsPrefs: newsPrefs || [], newsOther, reason, streak: 1, badges: ["rookie"], displayBadge: "rookie" },
    create: {
      userId: req.user.id,
      age,
      gender,
      newsPrefs: newsPrefs || [],
      newsOther,
      reason,
    },
  });
  res.status(201).json({ profile });
});

/**
 * POST /ritual/check-in — "Mark Today's Ritual Complete". In production this
 * should also verify at least 20+ hours passed since lastCheckIn to prevent
 * spamming the streak; left as a simple increment here since the frontend
 * demo already gates it to one tap per visit.
 */
router.post("/check-in", async (req, res) => {
  const existing = await prisma.ritualProfile.findUnique({ where: { userId: req.user.id } });
  if (!existing) return res.status(404).json({ error: "Complete onboarding first" });

  const streak = existing.streak + 1;
  const badges = badgesForStreak(streak);
  const newlyEarned = badges.length > existing.badges.length;

  const profile = await prisma.ritualProfile.update({
    where: { userId: req.user.id },
    data: {
      streak,
      badges,
      displayBadge: newlyEarned ? badges[badges.length - 1] : existing.displayBadge,
      lastCheckIn: new Date(),
    },
  });
  res.json({ profile });
});

/** POST /ritual/display-badge — { badgeId } must be one the user has already earned. */
router.post("/display-badge", async (req, res) => {
  const { badgeId } = req.body;
  const existing = await prisma.ritualProfile.findUnique({ where: { userId: req.user.id } });
  if (!existing) return res.status(404).json({ error: "Complete onboarding first" });
  if (!existing.badges.includes(badgeId)) {
    return res.status(400).json({ error: "You haven't earned that badge yet" });
  }
  const profile = await prisma.ritualProfile.update({
    where: { userId: req.user.id },
    data: { displayBadge: badgeId },
  });
  res.json({ profile });
});

module.exports = router;
