// Vercel Serverless Function: /api/generate-storyboard
// Generates Carol Gray 10.2–aligned Preschool Visual Storyboards / Social Stories for VeGu
// Supports 1-page (4 or 6 panels) or multi-page (8 or 12 panels across 2-3 US Letter pages)

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-gemini-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      situation = '',
      panelCount = 6,   // 4, 6, 8, or 12
      tone = 'soothing'
    } = body;

    const safePanels = [4, 6, 8, 12].includes(Number(panelCount)) ? Number(panelCount) : 6;
    const apiKey = process.env.GEMINI_API_KEY || req.headers['x-gemini-key'] || '';

    if (!apiKey) {
      return res.status(200).json({
        source: 'missing_key',
        error: 'GEMINI_API_KEY not configured on Vercel (or in local-config.js). Using smart offline storyboard builder.'
      });
    }

    const systemPrompt = `You are a pediatric Autism Specialist & Special Education Teacher designing a Carol Gray 10.2–compliant Visual Social Story Storyboard for a 4-year-old boy named VeGu.

STRICT CLINICAL & PRIVACY RULES:
- Always use "I" (first-person perspective) or "VeGu" (never full names). English only.
- Carol Gray 10.2 Sentence Ratio: At least 2-5 Descriptive, Perspective, or Affirmative sentences for every 1 Directive ("I can...") sentence.
- NEVER use bossy, negative, or scary words ("don't", "stop", "no hitting", "must", "bad"). Always describe what WILL happen and what VeGu CAN do calmly.
- Keep EVERY panel to ONE short, concrete preschool sentence (5-10 simple words max — VeGu has Receptive < Expressive, PLS-5 SS 58).
- 3-Part Narrative Arc:
  - Panel 1 (Introduction): Neutrally introduces the everyday situation.
  - Middle Panels (Body): Step-by-step concrete sequence, sensory reassurance, and a calm coping/communication choice (e.g., "I can ask for Help or Break", "I can count my stars").
  - Final Panel (Conclusion): Warm affirmative celebration & safe outcome.
- Visuals: Do NOT output raw SVG code. For each panel, pick the single most accurate standard Unicode emoji in "icon" (e.g., 🚗, 🧼, ✂️, 🩺, 🛒, 🛏️, 🦖, 🍽️, ⏱️, 🙋‍♂️, 😊, ⭐) PLUS a short "photoIdea" suggesting what real photo parents (VaGu/ShGu) could snap on their phone!

Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "title": "Short warm story title (e.g., 'Waiting Calmly for Lunch')",
  "subtitleTag": "VISUAL SOCIAL STORY · ROUTINE",
  "whenToRead": "1 short parent tip on WHEN to read this proactively while VeGu is calm",
  "copingCue": "1 short calm phrase VeGu can say or tap (e.g., 'Wait 60 seconds' or 'Break please!')",
  "panels": [
    {
      "step": 1,
      "type": "Descriptive | Perspective | Directive | Affirmative",
      "headline": "2-3 WORD PANEL HEADER",
      "sentence": "One short soothing first-person sentence (5-10 words).",
      "icon": "🍽️",
      "photoIdea": "Photo of VeGu's own kitchen table or snack box"
    }
  ]
}
Provide EXACTLY ${safePanels} sequential panels in the "panels" array. Tone: ${tone}.`;

    const preferredModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const candidateModels = [...new Set([
      preferredModel,
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3-flash-preview',
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
      'gemini-3.5-flash'
    ])];

    let data = null;
    let usedModel = preferredModel;
    let lastStatus = 500;
    let lastErr = 'Gemini Storyboard request failed';

    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const gRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: systemPrompt + '\n\nSITUATION TO CREATE STORYBOARD FOR:\n' + (situation || 'Washing hands calmly before lunch') }] }],
          generationConfig: { temperature: 0.55, responseMimeType: 'application/json' }
        })
      });
      const parsed = await gRes.json().catch(() => ({}));
      if (gRes.ok) {
        data = parsed;
        usedModel = model;
        break;
      }
      lastStatus = gRes.status;
      lastErr = parsed?.error?.message || `HTTP ${gRes.status} on ${model}`;
      if (gRes.status !== 404 && gRes.status !== 503 && gRes.status !== 429) {
        return res.status(gRes.status).json({ error: lastErr });
      }
    }

    if (!data) return res.status(lastStatus).json({ error: lastErr });

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textPart = parts.find(p => typeof p.text === 'string' && !p.thought) || parts.find(p => typeof p.text === 'string');
    const cleaned = (textPart ? textPart.text : '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const storyboard = JSON.parse(cleaned);

    return res.status(200).json({
      ok: true,
      source: 'gemini',
      model: usedModel,
      storyboard
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Storyboard generation failed' });
  }
};
