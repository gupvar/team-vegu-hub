// Vercel Serverless Function: /api/suggest-next-steps
// Human-in-the-Loop Clinical Copilot for Parents (VaGu/ShGu) and BCBA/RBTs (StMa/VyNg/WiCo/MaGa)
// Analyzes VeGu's live Goal Mastery, recent 5-trial logs, keywords & phrases to suggest 3 next steps WITH a clear "Why?"

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-gemini-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      roleKey = 'admin',
      activePerson = 'VaGu (Parent)',
      curriculumMode = 'research',
      goalsSnapshot = [],
      recentLogs = [],
      recentPhrases = []
    } = body;

    const apiKey = process.env.GEMINI_API_KEY || req.headers['x-gemini-key'] || '';
    if (!apiKey) {
      return res.status(200).json({
        source: 'missing_key',
        error: 'GEMINI_API_KEY not configured on Vercel (or in local-config.js). Using instant clinical rules engine.'
      });
    }

    const isAba = roleKey === 'aba';
    const goalsTxt = goalsSnapshot.map(g =>
      `- ${g.id} (${g.isIep ? 'IEP' : 'Non-IEP'} · ${g.domain}): ${g.shortName} | Current: ${g.currentPct}% vs Target: ${g.targetPct}% (${g.sessionsCount} logs)`
    ).join('\n');

    const logsTxt = recentLogs.slice(0, 8).map(h =>
      `- ${h.date} | ${h.author} | ${h.goalId || h.track} | ${h.pct}% Indep [${(h.trials || []).join(' ')}] | Keywords: ${(h.keywords || []).join(' ')} | Note: ${h.note}`
    ).join('\n');

    const phrasesTxt = recentPhrases.slice(0, 5).map(p => `- ${p.phrase} (${p.stage})`).join('\n');

    const prompt = `You are a pediatric BCBA & SLP Clinical Copilot assisting ${isAba ? 'the ABA clinical team (' + activePerson + ')' : 'Parents (' + activePerson + ')'} for a 4-year-old boy named VeGu.

KEY RULES:
- Use 4-letter short codes ONLY (VeGu, VaGu, ShGu, StMa, VyNg, WiCo, MaGa). English only.
- Keep a HUMAN IN THE LOOP: propose concrete next steps that a parent or BCBA can approve with 1 click, ALWAYS explaining a crystal-clear, data-grounded "WHY" referencing VeGu's actual scores, prompt patterns, or keywords.
- Tone: ${isAba ? 'Concise clinical BCBA/RBT fidelity focus (prompt fading, generalization, 5-trial fine-motor cap, cross-RBT consistency).' : 'Warm, encouraging, plain-English parent home carryover focus (10-minute joyful play, 3-5 word cues, 8s wait).'}

VEGU'S LIVE GOAL MASTERY SNAPSHOT:
${goalsTxt}

RECENT 5-TRIAL SESSION LOGS & KEYWORDS:
${logsTxt}

RECENT SPONTANEOUS NLA PHRASES:
${phrasesTxt}

Return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "suggestions": [
    {
      "id": "sug-1",
      "category": "Advance / Generalize | Scaffold / Fade Prompts | Behavior & Regulation | Home Carryover | IEP Mastery Probe",
      "urgency": "high | medium | win",
      "title": "Short imperative action headline (5-10 words)",
      "why": "2 crisp sentences explaining EXACTLY WHY based on VeGu's recent scores, prompt codes, or keywords.",
      "recommendedMode": "research | traditional",
      "goalId": "Exact matching Goal ID from snapshot above",
      "domain": "ABA | Speech | OT / Fine Motor | IEP Goal",
      "template": "dtt | nla_gestalt | jasper_map | vsd_kitchen | praxis_road | wait_fct",
      "cadence": "single | sessions | weekly",
      "sheetCount": 2,
      "assignTo": "parents | aba | both",
      "worksheetPrompt": "Ready-to-run AI worksheet prompt tailored to execute this exact next step"
    }
  ]
}
Return EXACTLY 3 high-impact, distinct next-step suggestions (e.g., 1 addressing the biggest current gap/trigger, 1 advancing a growing/mastered goal to generalization or IEP probe, and 1 bridging Home <-> ABA carryover).`;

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
    let lastErr = 'Gemini Copilot request failed';

    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const gRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, responseMimeType: 'application/json' }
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
    const out = JSON.parse(cleaned);

    return res.status(200).json({
      ok: true,
      source: 'gemini_copilot',
      model: usedModel,
      suggestions: Array.isArray(out.suggestions) ? out.suggestions : []
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Next-step suggestion failed' });
  }
};
