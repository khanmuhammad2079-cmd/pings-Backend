const express = require("express");
const prisma = require("../config/prisma");
const { seedDatabase } = require("../services/seedData");

const router = express.Router();

/**
 * GET /admin/seed?key=YOUR_SEED_KEY
 *
 * Exists because Render's free tier doesn't include Shell/SSH access, so
 * `npm run seed` isn't runnable interactively there. Visiting this URL once
 * (with the right key) does the same thing. Safe to call more than once —
 * seedDatabase() checks for existing data and skips if already seeded.
 */
router.get("/seed", async (req, res) => {
  const key = req.query.key;
  if (!process.env.SEED_KEY || key !== process.env.SEED_KEY) {
    return res.status(401).json({ error: "Missing or incorrect key" });
  }

  try {
    const result = await seedDatabase(prisma);
    res.json(result);
  } catch (err) {
    console.error("Seed error:", err);
    res.status(500).json({ error: "Seeding failed", detail: err.message });
  }
});

module.exports = router;
