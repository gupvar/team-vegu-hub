// Vercel Serverless Function: /api/generate-worksheet
// Supports Single Sheet OR Progressive Multi-Sheet Series (Session-by-Session, Weekly, Monthly)
// Mapped directly to VeGu's IEP / ABA / Speech / OT Goals with step-by-step Parent & RBT Plan + Paper-to-App Tracker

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
      includePrintDots = true,
      cadence = 'single',      // 'single' | 'sessions' | 'weekly' | 'monthly'
      sheetCount = 1,          // 1 to 8
      iepGoal = null           // { id, domain, title, baseline, target, method, template }
    } = body;

    const safeSheetCount = Math.min(Math.max(Number(sheetCount) || 1, 1), 8);
    const safeCardCount = Math.min(Math.max(Number(cardCount) || 6, 4), 8);

    // Prefer Vercel Environment Variable so the key is NEVER exposed in GitHub/client code
    const apiKey = process.env.GEMINI_API_KEY || req.headers['x-gemini-key'] || '';

    if (!apiKey) {
      return res.status(200).json({
        source: 'missing_key',
        error: 'GEMINI_API_KEY not configured on Vercel (or in Parent Admin). Using local smart template fallback.'
      });
    }

    const goalContext = iepGoal
      ? `\nSELECTED IEP / CLINICAL GOAL TO ALIGN WITH:\n- Goal ID: ${iepGoal.id}\n- Domain: ${iepGoal.domain}\n- Goal Title: ${iepGoal.title}\n- Current Baseline: ${iepGoal.baseline}\n- Mastery Target: ${iepGoal.target}\n- Proven Method for VeGu: ${iepGoal.method}\n`
      : '';

    const cadenceGuide = safeSheetCount > 1
      ? `\nSERIES PROGRESSION REQUIREMENT (${cadence.toUpperCase()} — EXACTLY ${safeSheetCount} PROGRESSIVE SHEETS):
Design ${safeSheetCount} distinct, progressively scaffolded worksheets so each sheet advances VeGu's independence:
- Sheet 1: High-interest 3D-to-2D bridge / Errorless or Visual-Gestural model using favorite motivators (dinosaurs, cars, pretend kitchen).
- Middle sheets: Systematic prompt fading (Gestural -> Visual -> Independent), rotating fresh vocabulary/contexts while staying on the SAME IEP goal.
- Final sheet: Generalization & Independent Mastery Probe (mixed distractors / home-clinic transfer).
Give each sheet a clear "sequenceLabel" (e.g., "${cadence === 'sessions' ? 'Session 1 of ' + safeSheetCount : 'Week 1 of ' + safeSheetCount} · Phase Title").\n`
      : `\nGenerate EXACTLY 1 rich, ready-to-print worksheet inside the "worksheets" array.\n`;

    const systemInstructions = `You are a pediatric Autism Specialist, BCBA (StMa), and Speech-Language Pathologist designing printable, high-contrast visual worksheets for a 4-year-old boy named VeGu.

KEY LEARNER PROFILE FOR VeGu:
- Receptive < Expressive (PLS-5 Auditory SS 58 vs Expressive SS 67). Keep adult directions to 3-5 words + visual + 8-second silent wait.
- Strong visual/orthographic learner: 100% mastery on Letters B, V, C, counting 1-20, weather, circle time ("Everybody...").
- Massive 3D-vs-2D strength: 100% requesting 3D animal toys & rolling toy cars in NET play vs 20% on 2D flashcards.
- Fine motor: Strictly cap table trials at 5 trials (80% at 5 trials vs 0/6 at 6 trials). Needs helper-hand anchor or 3 pit-stop checkpoints for 5-inch cutting.
- Behavioral keys: Proactive FCT ("Help", "Open", "Stop", "Break") + 60s Visual Wait Mat prevent tangible-denial tantrums.
- Motivators: Dinosaurs, animal toys, cars/trucks, pretend kitchen, trampoline, sensory table, action songs.
- Name policy: Always use "VeGu" (never full names). English only (no Hindi).
${goalContext}${cadenceGuide}
CURRICULUM MODE REQUESTED: ${mode === 'research' ? 'RESEARCH-DRIVEN (NLA Mitigable Gestalt Phrases, JASPER 3D-to-2D Play Maps, Bedrock Print-Track Dots, Visual Scene Displays, Functional Praxis)' : 'TRADITIONAL (Structured ABA DTT Array-of-3, Analytic Speech, Least-to-Most Prompting)'}
TARGET DOMAIN: ${domain}
PREFERRED TEMPLATE: ${template}

Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "packTitle": "Short overall title for this worksheet or multi-sheet pack",
  "worksheets": [
    {
      "sequenceLabel": "Week 1 of 4 · 3D-to-2D Bridge (or Single Sheet)",
      "title": "Short, clear printable worksheet title for VeGu",
      "subtitleTag": "Short uppercase category tag (e.g., IEP SPEECH · PREPOSITIONS · WEEK 1)",
      "adultScript": "Exact 3-5 word adult verbal cue + 8-second silent wait reminder",
      "whyItHelpsVeGu": "1 sentence clinical rationale linking to VeGu's strengths",
      "sensoryPrime": "Quick 2-3 min sensory warm-up before starting",
      "masteryCriteria": "Clear mastery target (e.g., >= 4/5 Independent across 2 consecutive sessions)",
      "planSteps": [
        "1. Setup & Prime: Short concrete parent/RBT prep step",
        "2. Present & Cue: Exact 3-5 word cue + 8s silent wait",
        "3. Prompt Fade: Exact least-to-most fading step (Gestural -> Visual -> Indep)",
        "4. Reinforce & Log: 5-trial cap + celebrate + mark T1-T5 tracker below"
      ],
      "template": "${template}",
      "gestaltStem1": "Optional NLA stem 1 (e.g., LET'S GO...)",
      "gestaltStem2": "Optional NLA stem 2 (e.g., PUT IT IN...)",
      "zoneATitle": "Optional Zone A label",
      "zoneBTitle": "Optional Zone B label",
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
  ]
}
Provide EXACTLY ${safeSheetCount} item(s) in "worksheets", and EXACTLY ${safeCardCount} cards per worksheet. Do NOT generate raw SVG code — pick the single most accurate, concrete Unicode emoji for each card so the app renders verified professional picture-book vector art.`;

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
                { text: systemInstructions + '\n\nUSER WORKSHEET REQUEST:\n' + (prompt || `Create ${safeSheetCount} progressive ${domain} worksheet(s) for VeGu targeting ${iepGoal ? iepGoal.title : 'his current IEP/ABA targets'}.`) }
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
    const parsedOut = JSON.parse(cleaned);

    const worksheets = Array.isArray(parsedOut.worksheets) && parsedOut.worksheets.length > 0
      ? parsedOut.worksheets
      : [parsedOut];

    return res.status(200).json({
      ok: true,
      source: 'gemini',
      model: usedModel,
      includePrintDots,
      cadence,
      packTitle: parsedOut.packTitle || worksheets[0].title || 'Team VeGu Worksheet Pack',
      worksheet: worksheets[0],
      worksheets
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Worksheet generation failed' });
  }
};
