const express = require("express");
const prisma = require("../config/prisma");

const router = express.Router();

/** GET /jobs?lang=en&category=government — grouped by organization, latest posting first. */
router.get("/", async (req, res) => {
  const { lang = "en", category } = req.query;
  const where = { lang };
  if (category) where.category = category;

  const listings = await prisma.jobListing.findMany({ where, orderBy: { postedAt: "desc" } });

  const grouped = new Map();
  for (const job of listings) {
    if (!grouped.has(job.org)) grouped.set(job.org, []);
    grouped.get(job.org).push(job);
  }

  const orgs = Array.from(grouped.entries())
    .map(([org, jobs]) => ({
      org,
      jobs,
      latestPostedAt: Math.max(...jobs.map((j) => j.postedAt.getTime())),
    }))
    .sort((a, b) => b.latestPostedAt - a.latestPostedAt);

  res.json({ organizations: orgs });
});

module.exports = router;
