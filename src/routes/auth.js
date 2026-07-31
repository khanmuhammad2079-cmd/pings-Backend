const express = require("express");
const prisma = require("../config/prisma");
const { signToken, requireAuth } = require("../middleware/auth");

const router = express.Router();

function avatarLetterFrom(name) {
  return (name || "S").trim().charAt(0).toUpperCase();
}

async function findOrCreateUser({ provider, providerSub, email, phone, name }) {
  let user = email
    ? await prisma.user.findUnique({ where: { email } })
    : phone
    ? await prisma.user.findUnique({ where: { phone } })
    : null;

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: name || "Pings User",
        email: email || null,
        phone: phone || null,
        avatarLetter: avatarLetterFrom(name || phone || email),
        authProvider: provider,
        providerSub: providerSub || null,
        settings: { create: {} },
        ritualProfile: undefined, // created later once onboarding completes
      },
    });
  }
  return user;
}

/**
 * POST /auth/google
 * body: { idToken }
 * The frontend gets `idToken` from Google's Sign-In SDK, we verify it
 * server-side (never trust a client-supplied profile without verification).
 */
router.post("/google", async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) return res.status(400).json({ error: "idToken is required" });

  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    if (!verifyRes.ok) return res.status(401).json({ error: "Invalid Google token" });
    const payload = await verifyRes.json();

    if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({ error: "Token was not issued for this app" });
    }

    const user = await findOrCreateUser({
      provider: "GOOGLE",
      providerSub: payload.sub,
      email: payload.email,
      name: payload.name,
    });

    res.json({ token: signToken(user.id), user });
  } catch (err) {
    console.error("Google auth error:", err);
    res.status(500).json({ error: "Google sign-in failed" });
  }
});

/**
 * POST /auth/facebook
 * body: { accessToken }
 * Same pattern as Google: verify the token against Facebook's Graph API
 * before trusting any profile data.
 */
router.post("/facebook", async (req, res) => {
  const { accessToken } = req.body;
  if (!accessToken) return res.status(400).json({ error: "accessToken is required" });

  try {
    const debugRes = await fetch(
      `https://graph.facebook.com/debug_token?input_token=${accessToken}&access_token=${process.env.FACEBOOK_APP_ID}|${process.env.FACEBOOK_APP_SECRET}`
    );
    const debugData = await debugRes.json();
    if (!debugData.data?.is_valid || debugData.data.app_id !== process.env.FACEBOOK_APP_ID) {
      return res.status(401).json({ error: "Invalid Facebook token" });
    }

    const profileRes = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email&access_token=${accessToken}`
    );
    const profile = await profileRes.json();

    const user = await findOrCreateUser({
      provider: "FACEBOOK",
      providerSub: profile.id,
      email: profile.email,
      name: profile.name,
    });

    res.json({ token: signToken(user.id), user });
  } catch (err) {
    console.error("Facebook auth error:", err);
    res.status(500).json({ error: "Facebook sign-in failed" });
  }
});

/**
 * POST /auth/linkedin
 * body: { accessToken }
 * LinkedIn's OpenID Connect userinfo endpoint returns the verified profile
 * once you have a valid access token from their OAuth flow.
 */
router.post("/linkedin", async (req, res) => {
  const { accessToken } = req.body;
  if (!accessToken) return res.status(400).json({ error: "accessToken is required" });

  try {
    const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!profileRes.ok) return res.status(401).json({ error: "Invalid LinkedIn token" });
    const profile = await profileRes.json();

    const user = await findOrCreateUser({
      provider: "LINKEDIN",
      providerSub: profile.sub,
      email: profile.email,
      name: profile.name,
    });

    res.json({ token: signToken(user.id), user });
  } catch (err) {
    console.error("LinkedIn auth error:", err);
    res.status(500).json({ error: "LinkedIn sign-in failed" });
  }
});

/**
 * POST /auth/phone/send-code
 * body: { phone }
 * Sends an OTP via Twilio Verify. Requires a Twilio account + Verify service.
 */
router.post("/phone/send-code", async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "phone is required" });

  try {
    const auth = Buffer.from(
      `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
    ).toString("base64");
    const resp = await fetch(
      `https://verify.twilio.com/v2/Services/${process.env.TWILIO_VERIFY_SERVICE_SID}/Verifications`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: phone, Channel: "sms" }),
      }
    );
    if (!resp.ok) return res.status(502).json({ error: "Could not send verification code" });
    res.json({ sent: true });
  } catch (err) {
    console.error("Phone send-code error:", err);
    res.status(500).json({ error: "Failed to send code" });
  }
});

/**
 * POST /auth/phone/verify
 * body: { phone, code }
 */
router.post("/phone/verify", async (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) return res.status(400).json({ error: "phone and code are required" });

  try {
    const auth = Buffer.from(
      `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
    ).toString("base64");
    const resp = await fetch(
      `https://verify.twilio.com/v2/Services/${process.env.TWILIO_VERIFY_SERVICE_SID}/VerificationCheck`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: phone, Code: code }),
      }
    );
    const data = await resp.json();
    if (data.status !== "approved") return res.status(401).json({ error: "Incorrect code" });

    const user = await findOrCreateUser({ provider: "PHONE", phone, name: phone });
    res.json({ token: signToken(user.id), user });
  } catch (err) {
    console.error("Phone verify error:", err);
    res.status(500).json({ error: "Verification failed" });
  }
});

/** GET /auth/me — returns the signed-in user's profile. */
router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { settings: true, ritualProfile: true },
  });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ user });
});

/**
 * DELETE /auth/me — "Delete Profile". Cascades to every related table
 * (saved items, folders, ritual profile, test history, settings).
 */
router.delete("/me", requireAuth, async (req, res) => {
  await prisma.user.delete({ where: { id: req.user.id } });
  res.json({ deleted: true });
});

module.exports = router;
