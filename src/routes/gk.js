const express = require("express");
const prisma = require("../config/prisma");

const router = express.Router();

/** GET /gk?lang=en&category=national&days=7 */
router.get("/", async (req, res) => {
  const { lang = "en", category, days = 7 } = req.query;
  const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);

  const where = { lang, factDate: { gte: since } };
  if (category) where.category = category;

  const facts = await prisma.gKFact.findMany({ where, orderBy: { factDate: "desc" } });
  res.json({ items: facts });
});

module.exports = router;
