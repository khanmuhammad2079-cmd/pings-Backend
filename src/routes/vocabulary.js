const express = require("express");
const prisma = require("../config/prisma");

const router = express.Router();

/** GET /vocabulary — Vocabulary is English-only on the frontend, so lang is fixed. */
router.get("/", async (_req, res) => {
  const words = await prisma.vocabWord.findMany({ where: { lang: "en" }, orderBy: { word: "asc" } });
  res.json({
    words: words.filter((w) => w.type === "vocab"),
    linkers: words.filter((w) => w.type === "linker"),
  });
});

module.exports = router;
