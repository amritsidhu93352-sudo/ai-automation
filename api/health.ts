import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const metaConfigured = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
  const firebaseAdminConfigured = Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
  );
  const firebaseClientConfigured = Boolean(
    process.env.VITE_FIREBASE_API_KEY && process.env.VITE_FIREBASE_PROJECT_ID
  );

  return res.status(200).json({
    geminiConfigured,
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    metaConfigured,
    firebaseClientConfigured,
    firebaseAdminConfigured,
    cronConfigured: Boolean(process.env.CRON_SECRET),
    serverTime: new Date().toISOString(),
  });
}
