import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const graphVersion = process.env.META_GRAPH_VERSION || 'v22.0';

  if (!appId || !appSecret) {
    return res.status(503).json({
      error: 'META_NOT_CONFIGURED',
      message:
        'Meta App credentials (META_APP_ID and META_APP_SECRET) are not configured. Add them in Vercel Environment Variables to enable official Instagram & Facebook OAuth.',
    });
  }

  const host = req.headers.host || 'localhost:5173';
  const proto = host.includes('localhost') ? 'http' : 'https';
  const redirectUri = process.env.META_REDIRECT_URI || `${proto}://${host}/api/meta/callback`;
  const state = crypto.randomBytes(16).toString('hex');

  const scopes = [
    'pages_show_list',
    'pages_read_engagement',
    'pages_manage_posts',
    'instagram_basic',
    'instagram_content_publish',
    'instagram_manage_insights',
  ].join(',');

  const authUrl = new URL(`https://www.facebook.com/${graphVersion}/dialog/oauth`);
  authUrl.searchParams.set('client_id', appId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', scopes);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', state);

  return res.status(200).json({ authUrl: authUrl.toString(), state, redirectUri });
}
