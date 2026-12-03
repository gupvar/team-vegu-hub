// Vercel Serverless Function: /api/generate-worksheet
// Uses Google Gemini API (process.env.GEMINI_API_KEY on Vercel, or optional x-gemini-key header for local/parent testing)
// Generates VeGu-tailored printable worksheets (NLA Gestalt, JASPER 3D-to-2D, Bedrock VSD, Functional Praxis, or ABA DTT)

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-gemini-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      prompt = '',
      domain = 'ABA',
      mode = 'research',
      template = 'dtt',
      cardCount = 6,
      includePrintDots = true
    } = body;

    // Prefer Vercel Environment Variable so the key is NEVER exposed in GitHub/client code
    const apiKey = process.env.GEMINI_API_KEY || req.headers['x-gemini-key'] || '';

    if (!apiKey) {
      return res.status(200).json({
        source: 'missing_key',
        error: 'GEMINI_API_KEY not configured on Vercel (or in Parent Admin). Using local smart template fallback.'
      });
    }

    const systemInstructions = `You are a pediatric Autism Specialist, BCBA, and SLP designing a printable, high-contrast visual worksheet for a 4-year-old boy named VeGu.

KEY LEARNER PROFILE FOR VeGu:
- Receptive < Expressive (PLS-5 Auditory SS 58 vs Expressive SS 67). Keep adult directions to 3-5 words + visual + 8-second silent wait.
- Strong visual/orthographic learner: 100% mastery on Letters B, V, C, counting 1-20, weather, circle time ("Everybody...").
- Massive 3D-vs-2D strength: 100% requesting 3D animal toys & rolling toy cars in NET play vs 20% on 2D flashcards.
- Fine motor: Strictly cap table trials at 4-5 trials (80% at 5 trials vs 0/6 at 6 trials). Needs helper-hand anchor or 3 pit-stop checkpoints for 5-inch cutting.
- Behavioral keys: Proactive FCT ("Help", "Open", "Stop", "Break") + 60s Visual Wait Mat prevent tangible-denial tantrums.
- Motivators: Dinosaurs, animal toys, cars/trucks, pretend kitchen, trampoline, sensory table, action songs.
- Name policy: Always use "VeGu" (never full names). English only (no Hindi).

CURRICULUM MODE REQUESTED: ${mode === 'research' ? 'RESEARCH-DRIVEN (NLA Mitigable Gestalt Phrases, JASPER 3D-to-2D Play Maps, Bedrock Print-Track Dots, Visual Scene Displays, Functional Praxis)' : 'TRADITIONAL (Structured ABA DTT Array-of-3, Analytic Speech, Least-to-Most Prompting)'}
TARGET DOMAIN: ${domain}
PREFERRED TEMPLATE: ${template}
REQUESTED CARD COUNT: ${cardCount}

Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "title": "Short, clear printable worksheet title for VeGu",
  "subtitleTag": "Short uppercase category tag (e.g., JASPER 3D-TO-2D PLAY MAP · ABA + SPEECH)",
  "adultScript": "Exact 3-5 word adult verbal cue + 8-second wait reminder",
  "whyItHelpsVeGu": "1-2 sentence clinical rationale linking to VeGu's strengths",
  "sensoryPrime": "Quick 2-3 min sensory warm-up before starting",
  "template": "${template}",
  "gestaltStem1": "Optional NLA stem 1 if template is nla_gestalt (e.g., LET'S GO...)",
  "gestaltStem2": "Optional NLA stem 2 if template is nla_gestalt (e.g., PUT IT IN...)",
  "zoneATitle": "Optional Zone A label if sorting/jasper_map",
  "zoneBTitle": "Optional Zone B label if sorting/jasper_map",
  "jointAttentionPrompt": "1 playful surprise idea to spark eye contact / shared pointing",
  "cards": [
    {
      "label": "SHORT BOLD LABEL (1-3 words)",
      "sub": "Short prompt or function clue (3-6 words)",
      "cat": "Category badge",
      "icon": "Single exact standard Unicode emoji matching the object (e.g. 🚗, 🚕, 🚒, 🚚, 🦖, 🦕, 🏠, 🍎, 🍴, 🪥, ✂️, ☂️, 🐶, 🐱, ⚽, ☀️). NEVER include raw SVG markup.",
      "wordCount": 2
    }
  ]
}
Provide exactly ${Math.min(Math.max(Number(cardCount) || 6, 3), 10)} cards in the cards array. Do NOT generate raw SVG code — pick the single most accurate, concrete Unicode emoji for each card so the app renders a verified professional picture-book vector illustration.`;

    const preferredModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const candidateModels = [...new Set([preferredModel, 'gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.5-flash'])];

    let data = null;
    let usedModel = preferredModel;
    let lastStatus = 500;
    let lastErrorMsg = 'Gemini API request failed';

    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: systemInstructions + '\n\nUSER WORKSHEET REQUEST:\n' + (prompt || `Create a ${domain} worksheet for VeGu using ${template} layout.`) }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: 'application/json'
          }
        })
      });

      const parsed = await geminiRes.json().catch(() => ({}));
      if (geminiRes.ok) {
        data = parsed;
        usedModel = model;
        break;
      }
      lastStatus = geminiRes.status;
      lastErrorMsg = parsed?.error?.message || `Gemini API failed on ${model}`;
      if (geminiRes.status !== 404 && geminiRes.status !== 503 && geminiRes.status !== 429) {
        return res.status(geminiRes.status).json({ error: lastErrorMsg, details: parsed });
      }
    }

    if (!data) {
      return res.status(lastStatus).json({ error: lastErrorMsg });
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textPart = parts.find(p => typeof p.text === 'string' && !p.thought) || parts.find(p => typeof p.text === 'string');
    const rawText = textPart ? textPart.text : '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const worksheet = JSON.parse(cleaned);

    return res.status(200).json({
      ok: true,
      source: 'gemini',
      model: usedModel,
      includePrintDots,
      worksheet
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Worksheet generation failed' });
  }
};
