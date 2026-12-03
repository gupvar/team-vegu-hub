// Vercel Serverless Function: /api/notify
// Sends real email notifications (via Resend API if RESEND_API_KEY is configured in Vercel)
// AND/OR posts to a Slack / Teams / Discord / Google Chat / Zapier Webhook URL.

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      recipients = [],
      subject = 'Team VeGu Update',
      message = '',
      sender = 'Team VeGu Hub',
      tag = 'Update',
      webhookUrl = ''
    } = body;

    const results = { emailSent: false, webhookSent: false, providers: [] };

    // 1. Optional Resend Email Delivery (set RESEND_API_KEY & optional RESEND_FROM_EMAIL in Vercel Env Vars)
    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Team VeGu Hub <onboarding@resend.dev>';
    const validEmails = (Array.isArray(recipients) ? recipients : []).filter(e => typeof e === 'string' && e.includes('@'));

    if (resendKey && validEmails.length > 0) {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromEmail,
          to: validEmails,
          subject: `[Team VeGu · ${tag}] ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; border: 2px solid #1270da; border-radius: 14px; padding: 20px;">
              <div style="background: #1270da; color: #fff; padding: 10px 14px; border-radius: 8px; font-weight: bold;">
                Team VeGu: Parents &amp; ABA Hub · ${tag}
              </div>
              <p style="margin-top: 14px; font-size: 14px; color: #334155;"><strong>From:</strong> ${sender}</p>
              <div style="background: #f8fafc; border-left: 4px solid #16a34a; padding: 12px 14px; margin: 12px 0; font-size: 15px; color: #0f172a; white-space: pre-wrap;">${message}</div>
              <p style="font-size: 12px; color: #64748b;">Sent from Team VeGu Hub. Log in to view updated charts, saved worksheets, and session history.</p>
            </div>
          `
        })
      });
      if (emailRes.ok) {
        results.emailSent = true;
        results.providers.push('resend_email');
      } else {
        const errData = await emailRes.json().catch(() => ({}));
        results.emailError = errData.message || 'Resend API returned error';
      }
    }

    // 2. Optional Webhook Notification (Slack, Discord, Google Chat, Zapier, Make, Teams)
    const activeWebhook = webhookUrl || process.env.NOTIFY_WEBHOOK_URL || '';
    if (activeWebhook && activeWebhook.startsWith('http')) {
      const textPayload = `*[Team VeGu · ${tag}]* (${sender})\n*${subject}*\n${message}`;
      const whRes = await fetch(activeWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textPayload, content: textPayload })
      });
      if (whRes.ok) {
        results.webhookSent = true;
        results.providers.push('webhook');
      }
    }

    return res.status(200).json({
      ok: true,
      ...results,
      note: (!results.emailSent && !results.webhookSent)
        ? 'No server email/webhook key configured yet — client mailto: fallback available.'
        : 'Notification delivered!'
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Notification failed' });
  }
};
