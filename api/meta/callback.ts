import type { VercelRequest, VercelResponse } from '@vercel/node';
import { encryptToken } from './_crypto.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { code, error, error_description } = req.query;

  if (error) {
    return res.redirect(
      `/?meta_error=${encodeURIComponent(String(error_description || error))}`
    );
  }

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Missing OAuth authorization code' });
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const graphVersion = process.env.META_GRAPH_VERSION || 'v22.0';

  if (!appId || !appSecret) {
    return res.status(503).json({
      error: 'META_NOT_CONFIGURED',
      message: 'META_APP_ID and META_APP_SECRET must be set on the server.',
    });
  }

  const host = req.headers.host || 'localhost:5173';
  const proto = host.includes('localhost') ? 'http' : 'https';
  const redirectUri = process.env.META_REDIRECT_URI || `${proto}://${host}/api/meta/callback`;

  try {
    // 1. Exchange code for short-lived token
    const tokenUrl = new URL(`https://graph.facebook.com/${graphVersion}/oauth/access_token`);
    tokenUrl.searchParams.set('client_id', appId);
    tokenUrl.searchParams.set('redirect_uri', redirectUri);
    tokenUrl.searchParams.set('client_secret', appSecret);
    tokenUrl.searchParams.set('code', code);

    const shortRes = await fetch(tokenUrl.toString());
    const shortData = (await shortRes.json()) as { access_token?: string; error?: { message: string } };
    if (!shortRes.ok || !shortData.access_token) {
      return res.redirect(
        `/?meta_error=${encodeURIComponent(shortData.error?.message || 'OAuth token exchange failed')}`
      );
    }

    // 2. Exchange for long-lived user token (60 days)
    const longUrl = new URL(`https://graph.facebook.com/${graphVersion}/oauth/access_token`);
    longUrl.searchParams.set('grant_type', 'fb_exchange_token');
    longUrl.searchParams.set('client_id', appId);
    longUrl.searchParams.set('client_secret', appSecret);
    longUrl.searchParams.set('fb_exchange_token', shortData.access_token);

    const longRes = await fetch(longUrl.toString());
    const longData = (await longRes.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    const userToken = longData.access_token || shortData.access_token;
    const expiresInSec = longData.expires_in || 5184000;
    const expiresAt = new Date(Date.now() + expiresInSec * 1000).toISOString();

    // 3. Fetch connected Facebook Pages & linked Instagram Business/Creator Accounts
    const pagesUrl = new URL(`https://graph.facebook.com/${graphVersion}/me/accounts`);
    pagesUrl.searchParams.set(
      'fields',
      'id,name,access_token,picture{url},instagram_business_account{id,username,name,profile_picture_url}'
    );
    pagesUrl.searchParams.set('access_token', userToken);

    const pagesRes = await fetch(pagesUrl.toString());
    const pagesJson = (await pagesRes.json()) as {
      data?: Array<{
        id: string;
        name: string;
        access_token: string;
        picture?: { data?: { url?: string } };
        instagram_business_account?: {
          id: string;
          username?: string;
          name?: string;
          profile_picture_url?: string;
        };
      }>;
    };

    const accounts: Array<Record<string, unknown>> = [];
    for (const page of pagesJson.data || []) {
      accounts.push({
        id: `fb_${page.id}`,
        platform: 'facebook',
        accountId: page.id,
        accountName: page.name,
        username: page.name,
        profilePictureUrl: page.picture?.data?.url || '',
        accountType: 'Page',
        status: 'connected',
        tokenExpiresAt: expiresAt,
        encryptedToken: encryptToken(page.access_token),
        permissions: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
        connectedAt: new Date().toISOString(),
      });

      if (page.instagram_business_account) {
        const ig = page.instagram_business_account;
        accounts.push({
          id: `ig_${ig.id}`,
          platform: 'instagram',
          accountId: ig.id,
          accountName: ig.name || ig.username || 'Instagram Professional',
          username: ig.username || ig.id,
          profilePictureUrl: ig.profile_picture_url || '',
          accountType: 'Business',
          status: 'connected',
          tokenExpiresAt: expiresAt,
          encryptedToken: encryptToken(page.access_token),
          permissions: ['instagram_basic', 'instagram_content_publish', 'instagram_manage_insights'],
          connectedAt: new Date().toISOString(),
        });
      }
    }

    // Store encrypted session payload in an HttpOnly cookie so frontend never sees raw Meta tokens
    const encoded = Buffer.from(JSON.stringify(accounts)).toString('base64url');
    res.setHeader(
      'Set-Cookie',
      `vf_meta_accounts=${encoded}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
    );

    return res.redirect('/?meta_connected=1');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Meta OAuth callback error';
    return res.redirect(`/?meta_error=${encodeURIComponent(msg)}`);
  }
}
