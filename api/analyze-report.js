// Vercel Serverless Function: /api/analyze-report
// Uses Google Gemini Multimodal API to read uploaded RBT Session Reports, IEP Reports, Speech/OT Evals
// Supports native PDF (application/pdf), Images (PNG/JPG/WebP), and extracted DOCX/TXT/MD/CSV text.
// Synthesizes structured updates for VeGu's Goal Mastery Board, 5-Trial History, NLA Phrases & Next Worksheets.

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-gemini-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      fileName = 'Uploaded_Report',
      mimeType = 'text/plain',
      base64Data = '',
      extractedText = '',
      existingGoals = [],
      reportHint = ''
    } = body;

    const apiKey = process.env.GEMINI_API_KEY || req.headers['x-gemini-key'] || '';
    if (!apiKey) {
      return res.status(200).json({
        source: 'missing_key',
        error: 'GEMINI_API_KEY not configured on Vercel (or in Parent Admin / local-config.js).'
      });
    }

    const goalsSummary = (Array.isArray(existingGoals) ? existingGoals : [])
      .map(g => `- ${g.id} (${g.isIep ? 'IEP' : 'Non-IEP'} · ${g.domain}): ${g.shortName} [Baseline ${g.baselinePct}% -> Target ${g.targetPct}%]`)
      .join('\n');

    const systemPrompt = `You are an expert pediatric BCBA, Speech-Language Pathologist, and Autism IEP Coordinator synthesizing an uploaded clinical/school report for a 4-year-old boy named VeGu.

PRIVACY & STYLE RULES (CRITICAL):
- NEVER output full personal names. Convert every person's name into a 4-letter short code (First 2 letters of first name + First 2 letters of last name, e.g., Vedant Gupta -> VeGu, Stephi Mathew -> StMa, Vy Nguyen -> VyNg, Winston Codling -> WiCo, Matthew Garavaglia -> MaGa, Varun Gupta -> VaGu, Shivi Gupta -> ShGu).
- English only. Crisp, factual, actionable data grounded strictly in the uploaded report.

EXISTING GOALS IN TEAM VeGu HUB (map findings to these exact IDs whenever relevant):
${goalsSummary || '- IEP-SP-01 (Prepositions), IEP-SP-02 (NLA 2-4 Word Phrases), IEP-SP-03 (Sorting), IEP-SP-04 (Emotions/Helpers), ABA-01 (FCT & 60s Wait), ABA-02 (3D-to-2D Bridge), IEP-OT-01 (5-Inch Cut), IEP-OT-02 (5-Inch Coloring), IEP-ADL-01 (9-Step Hand-Washing)'}

UPLOADED FILE: ${fileName} (${mimeType})
${reportHint ? 'USER CONTEXT HINT: ' + reportHint : ''}

Analyze the attached report and return ONLY valid JSON (no markdown fences) matching this exact schema:
{
  "reportType": "e.g., ABA RBT Session Report / IEP Progress Report / Speech-OT Evaluation",
  "reportDate": "Date from report (e.g., 11/25/2026) or Today",
  "providerInitials": "4-letter short code of provider/author (e.g., VyNg, WiCo, MaGa, StMa, SLP, IEP)",
  "reportSummary": "2-3 crisp sentences summarizing top wins, key challenges, and what methods worked best for VeGu.",
  "keywords": ["#PromptFade", "#5TrialCap", "#FCT-Help"],
  "trialLogsToAdd": [
    {
      "goalId": "Matching ID from EXISTING GOALS above (or empty string if new)",
      "track": "ABA | Speech | OT / Fine Motor | IEP Goal",
      "pct": 80,
      "trials": ["I", "I", "I", "I", "G"],
      "keywords": ["#PromptFade", "#3D-to-2D"],
      "note": "Concise clinical summary of trials & prompt fading observed for this target"
    }
  ],
  "newGoalsSuggested": [
    {
      "isIep": true,
      "domain": "Speech | ABA | OT / Fine Motor | Home / Life Skill | Social / Play | IEP Goal",
      "shortName": "Short clear goal title ONLY if report introduces a target NOT already covered by existing goals",
      "baselinePct": 30,
      "targetPct": 80,
      "assignedTo": "both | parents | aba",
      "tip": "Concrete research-driven or ABA strategy for parents & RBTs"
    }
  ],
  "phrasesHeard": [
    {
      "stage": "Stage 1 Gestalt | Stage 2 Mitigated | Stage 3+ Generated",
      "phrase": "\"Exact or paraphrased spontaneous phrase VeGu said\"",
      "context": "Brief context from report"
    }
  ],
  "methodInsights": [
    "Short bullet: what worked well or triggered difficulty (e.g., 5-trial cap prevented fatigue; 60s Wait Mat needed before lunch)"
  ],
  "recommendedNextWorksheet": {
    "goalId": "Top priority goalId from EXISTING GOALS",
    "domain": "ABA | Speech | OT / Fine Motor | IEP Goal",
    "template": "dtt | nla_gestalt | jasper_map | vsd_kitchen | praxis_road | wait_fct",
    "prompt": "Ready-to-run AI worksheet prompt addressing the #1 priority gap in this report"
  }
}
Provide 1-4 high-value items in trialLogsToAdd (normalized to 5 representative trial codes from I/G/V/P/M/NR matching the report's observed accuracy %), 0-3 items in newGoalsSuggested (empty array if existing goals already cover everything), and 0-4 items in phrasesHeard.`;

    const parts = [{ text: systemPrompt }];
    const isBinarySupported = /^(application\/pdf|image\/(png|jpeg|jpg|webp))$/.test(mimeType);

    if (base64Data && isBinarySupported) {
      parts.push({
        inlineData: {
          mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: base64Data
        }
      });
    } else if (extractedText) {
      parts.push({
        text: `\n=== REPORT DOCUMENT TEXT ===\n${String(extractedText).slice(0, 60000)}`
      });
    } else {
      return res.status(400).json({ error: 'No readable file content or text provided.' });
    }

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
    let lastErr = 'Gemini Multimodal request failed';

    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const gRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json'
          }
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
        return res.status(gRes.status).json({ error: lastErr, details: parsed });
      }
    }

    if (!data) {
      return res.status(lastStatus).json({ error: lastErr });
    }

    const outParts = data?.candidates?.[0]?.content?.parts || [];
    const textPart = outParts.find(p => typeof p.text === 'string' && !p.thought) || outParts.find(p => typeof p.text === 'string');
    const rawText = textPart ? textPart.text : '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const synthesis = JSON.parse(cleaned);

    return res.status(200).json({
      ok: true,
      source: 'gemini_multimodal',
      model: usedModel,
      synthesis
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Report synthesis failed' });
  }
};
