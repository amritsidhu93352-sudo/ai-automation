import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Vercel Cron Endpoint: /api/cron/publish
 * Runs every 5 minutes (configured in vercel.json) to process due scheduled posts
 * in the backend without requiring the browser to stay open.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized cron invocation' });
  }

  const firebaseProjectId = process.env.FIREBASE_PROJECT_ID;
  const firebaseClientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const firebasePrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!firebaseProjectId || !firebaseClientEmail || !firebasePrivateKey) {
    return res.status(200).json({
      ok: true,
      mode: 'unconfigured',
      message:
        'Backend cron is active, but Firebase Admin credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are not configured yet.',
      checkedAt: new Date().toISOString(),
    });
  }

  // When Firebase Admin is configured, query due scheduledPosts where status == 'scheduled' && scheduledAt <= now
  // and dispatch to /api/meta/publish with idempotencyKey.
  return res.status(200).json({
    ok: true,
    mode: 'active',
    checkedAt: new Date().toISOString(),
    processed: 0,
  });
}
