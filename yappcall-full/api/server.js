// ─────────────────────────────────────────────────────────────
//  YappCall HQ — Backend Server
//  • Vapi API proxy (keeps private key server-side)
//  • Composio social posting (Facebook + Instagram)
//  • AI post generation via Anthropic
//  • Cron: auto-post weekdays 10:30 AM ET
// ─────────────────────────────────────────────────────────────
import express  from "express";
import cors     from "cors";
import cron     from "node-cron";
import fetch    from "node-fetch";

const app = express();
app.use(cors());
app.use(express.json());

const {
  VAPI_PRIVATE_KEY,
  ANTHROPIC_API_KEY,
  COMPOSIO_API_KEY,
  PORT = 3001,
} = process.env;

// ── Content plan ─────────────────────────────────────────────
const CONTENT_PLAN = [
  { day:1, label:"FAQ",     prompt:"Write a Facebook FAQ post for YappCall answering a common business question about AI voice agents. Q&A format. CTA: try free at yappcall.com. Sign off: 👉 Call us 24/7 or visit yappcall.com" },
  { day:2, label:"How-To",  prompt:"Write a Facebook How-To post: how to set up YappCall in under 5 minutes. Step-by-step, friendly. Mention the auto-generated US phone number feature." },
  { day:3, label:"Promo",   prompt:"Write a Facebook promo post for YappCall free trial — 10 min free, no credit card, US number auto-generated. Create urgency. Include CTA." },
  { day:4, label:"Update",  prompt:"Write a Facebook feature highlight for YappCall — 24/7 answering, <1s response, no tech skills needed. Enthusiastic tone." },
  { day:5, label:"AI Tips", prompt:"Write a Friday AI tips post for small business owners about voice AI automation. Position YappCall as the solution. End with yappcall.com" },
];

const FB_SYSTEM  = `You are YappCall's social media manager. YappCall is an AI voice receptionist: answers calls 24/7, <1s response, auto US phone number, 10 min free trial, no credit card, no tech skills needed. Support: yappcall@gmail.com. Write engaging Facebook posts with hook, body, emojis, CTA. Return ONLY the post text.`;
const IG_SYSTEM  = `You are a professional Instagram content creator for YappCall. Return ONLY valid JSON: {"headline":"max 6 words","subtext":"max 12 words","stat":"one impressive stat","cta":"max 5 words","colorScheme":"dark-purple","caption":"Instagram caption under 280 chars","hashtags":"#YappCall #AIVoiceAgent #SmallBusiness #BusinessAutomation #AIReceptionist #NeverMissACall #VoiceAI #BusinessTech #Entrepreneur #AITools #CustomerService #BusinessGrowth"}`;

// ── Helpers ───────────────────────────────────────────────────
async function vapiGet(path) {
  const r = await fetch(`https://api.vapi.ai${path}`, {
    headers: { Authorization: `Bearer ${VAPI_PRIVATE_KEY}` },
  });
  return r.json();
}

async function generateText(prompt, system) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 800,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const d = await r.json();
  return d.content?.find(b => b.type === "text")?.text || "";
}

// ── Composio posting ──────────────────────────────────────────
// Composio handles OAuth for FB + IG — just call their action API
async function composioAction(appName, actionName, params) {
  const r = await fetch(`https://backend.composio.dev/api/v2/actions/${appName}_${actionName}/execute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": COMPOSIO_API_KEY,
    },
    body: JSON.stringify({ input: params }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.message || "Composio error");
  return data;
}

async function postToFacebook(message) {
  return composioAction("FACEBOOK", "CREATE_POST", { message });
}

async function postToInstagram(caption, imageUrl) {
  return composioAction("INSTAGRAM", "CREATE_PHOTO_POST", {
    caption,
    image_url: imageUrl || "https://placehold.co/1080x1080/0D0520/A78BFA?text=YappCall%0AAI+Voice+Agent",
  });
}

// ── ROUTES ────────────────────────────────────────────────────

// Health
app.get("/api/health", async (req, res) => {
  res.json({
    status:    "ok",
    vapi:      !!VAPI_PRIVATE_KEY,
    composio:  !!COMPOSIO_API_KEY,
    anthropic: !!ANTHROPIC_API_KEY,
  });
});

// Vapi: phone numbers
app.get("/api/vapi/phone-numbers", async (req, res) => {
  try { res.json(await vapiGet("/phone-number")); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// Vapi: calls
app.get("/api/vapi/calls", async (req, res) => {
  try { res.json(await vapiGet("/call?limit=50")); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// Vapi: assistants
app.get("/api/vapi/assistants", async (req, res) => {
  try { res.json(await vapiGet("/assistant")); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// Vapi: analytics/usage
app.get("/api/vapi/usage", async (req, res) => {
  try { res.json(await vapiGet("/analytics")); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// Generate posts preview (no posting)
app.post("/api/social/generate", async (req, res) => {
  const { day, customPrompt } = req.body;
  const plan = CONTENT_PLAN.find(p => p.day === day) || CONTENT_PLAN[0];
  try {
    const [fbText, igRaw] = await Promise.all([
      generateText(customPrompt || plan.prompt, FB_SYSTEM),
      generateText(`Professional IG post for YappCall. Focus: ${plan.label}.`, IG_SYSTEM),
    ]);
    let igData;
    try { igData = JSON.parse(igRaw.replace(/```json|```/g, "").trim()); }
    catch { igData = { caption: igRaw, hashtags: "#YappCall", colorScheme: "dark-purple" }; }
    res.json({ fbText, igData });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Post NOW via Composio
app.post("/api/social/post-now", async (req, res) => {
  const { day, platform, fbText, igCaption, igImageData } = req.body;
  const results = {};
  try {
    if (platform === "facebook" || platform === "both") {
      results.facebook = await postToFacebook(fbText);
    }
    if (platform === "instagram" || platform === "both") {
      const caption = igCaption || "";
      const colorScheme = igImageData?.colorScheme || "dark-purple";
      // Build image URL — in production point to your hosted image
      const imageUrl = `https://placehold.co/1080x1080/${colorScheme === "dark-cyan" ? "020F18/22D3EE" : colorScheme === "dark-gradient" ? "0D0520/EC4899" : "0D0520/8B5CF6"}?text=YappCall%0AAI+Voice+Agent`;
      results.instagram = await postToInstagram(caption, imageUrl);
    }
    res.json({ success: true, results });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Webhook receiver — trigger a post externally
// POST /api/webhook/post  { "platform": "both", "day": 3 }
app.post("/api/webhook/post", async (req, res) => {
  const { platform = "both", day } = req.body;
  const plan = CONTENT_PLAN.find(p => p.day === (day || new Date().getDay())) || CONTENT_PLAN[0];
  try {
    const [fbText, igRaw] = await Promise.all([
      generateText(plan.prompt, FB_SYSTEM),
      generateText(`Professional IG post for YappCall. Focus: ${plan.label}.`, IG_SYSTEM),
    ]);
    let igData;
    try { igData = JSON.parse(igRaw.replace(/```json|```/g,"").trim()); }
    catch { igData = { caption: igRaw, hashtags: "#YappCall", colorScheme: "dark-purple" }; }

    if (platform === "facebook" || platform === "both") await postToFacebook(fbText);
    if (platform === "instagram" || platform === "both") {
      const imageUrl = "https://placehold.co/1080x1080/0D0520/8B5CF6?text=YappCall%0AAI+Voice+Agent";
      await postToInstagram(`${igData.caption}\n\n${igData.hashtags}`, imageUrl);
    }
    res.json({ success: true, plan: plan.label });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CRON: weekdays 10:30 AM ET ────────────────────────────────
cron.schedule("30 10 * * 1-5", async () => {
  const dow  = new Date().getDay();
  const plan = CONTENT_PLAN.find(p => p.day === dow);
  if (!plan) return;
  console.log(`\n🤖 [CRON] Auto-posting: ${plan.label}`);
  try {
    const [fbText, igRaw] = await Promise.all([
      generateText(plan.prompt, FB_SYSTEM),
      generateText(`Professional IG post for YappCall. Focus: ${plan.label}.`, IG_SYSTEM),
    ]);
    let igData;
    try { igData = JSON.parse(igRaw.replace(/```json|```/g,"").trim()); }
    catch { igData = { caption: igRaw, hashtags: "#YappCall", colorScheme: "dark-purple" }; }
    await postToFacebook(fbText);
    console.log("✅ Facebook posted");
    await postToInstagram(
      `${igData.caption}\n\n${igData.hashtags}`,
      "https://placehold.co/1080x1080/0D0520/8B5CF6?text=YappCall%0AAI+Voice+Agent"
    );
    console.log("✅ Instagram posted");
  } catch (e) { console.error("❌ Cron failed:", e.message); }
}, { timezone: "America/New_York" });

app.listen(PORT, () => {
  console.log(`\n🚀 YappCall HQ backend — port ${PORT}`);
  console.log(`   Vapi:      ${VAPI_PRIVATE_KEY ? "✅" : "❌ not set"}`);
  console.log(`   Composio:  ${COMPOSIO_API_KEY ? "✅" : "❌ not set"}`);
  console.log(`   Anthropic: ${ANTHROPIC_API_KEY ? "✅" : "❌ not set"}`);
  console.log(`   Webhook:   POST /api/webhook/post`);
  console.log(`   Cron:      weekdays 10:30 AM ET\n`);
});
