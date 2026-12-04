// Vercel Serverless Function: /api/upload-media
// Optional cloud media storage for Team VeGu Mobile App (Photos & Videos).
// If BLOB_READ_WRITE_TOKEN is configured in Vercel Storage (Vercel Blob), uploads binary media
// and returns a permanent public URL. Otherwise returns graceful fallback instructions so the
// mobile app stores compressed photos in /api/sync and full videos in on-device IndexedDB.

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      fileName = `vegu-media-${Date.now()}`,
      mimeType = 'application/octet-stream',
      base64Data = ''
    } = body;

    const blobToken = process.env.BLOB_READ_WRITE_TOKEN || '';
    if (!blobToken) {
      return res.status(200).json({
        ok: false,
        mode: 'local_fallback',
        message: 'BLOB_READ_WRITE_TOKEN not configured on Vercel — saving thumbnail & metadata to cloud sync, full media locally.'
      });
    }

    if (!base64Data) {
      return res.status(400).json({ error: 'Missing base64Data' });
    }

    const cleanName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const binaryBuffer = Buffer.from(base64Data, 'base64');

    // Upload directly via Vercel Blob REST API (zero extra npm dependencies required!)
    const uploadUrl = `https://blob.vercel-storage.com/team-vegu/${Date.now()}-${cleanName}`;
    const blobRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${blobToken}`,
        'Content-Type': mimeType,
        'x-api-version': '7',
        'x-content-type': mimeType
      },
      body: binaryBuffer
    });

    const blobJson = await blobRes.json().catch(() => ({}));
    if (!blobRes.ok || !blobJson.url) {
      return res.status(200).json({
        ok: false,
        mode: 'local_fallback',
        error: blobJson?.error?.message || `Vercel Blob upload failed (HTTP ${blobRes.status})`
      });
    }

    return res.status(200).json({
      ok: true,
      mode: 'vercel_blob',
      url: blobJson.url,
      pathname: blobJson.pathname || cleanName,
      size: binaryBuffer.length
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Media upload failed' });
  }
};
