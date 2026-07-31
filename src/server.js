require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth");
const newsRoutes = require("./routes/news");
const vocabularyRoutes = require("./routes/vocabulary");
const gkRoutes = require("./routes/gk");
const jobsRoutes = require("./routes/jobs");
const savedRoutes = require("./routes/saved");
const ritualRoutes = require("./routes/ritual");
const examRoutes = require("./routes/exam");
const settingsRoutes = require("./routes/settings");
const adminRoutes = require("./routes/admin");
const { startScheduler } = require("./services/scheduler");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN?.split(",") || "*",
  })
);
app.use(express.json({ limit: "1mb" }));

// Basic protection against abuse; tune per-route if some endpoints need
// tighter or looser limits (e.g. /exam/quiz calls Claude and is heavier).
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get("/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.use("/auth", authRoutes);
app.use("/news", newsRoutes);
app.use("/vocabulary", vocabularyRoutes);
app.use("/gk", gkRoutes);
app.use("/jobs", jobsRoutes);
app.use("/saved", savedRoutes);
app.use("/ritual", ritualRoutes);
app.use("/exam", examRoutes);
app.use("/settings", settingsRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Pings API listening on port ${PORT}`);
  startScheduler();
});
