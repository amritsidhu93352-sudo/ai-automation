import type { VercelRequest, VercelResponse } from '@vercel/node';
import { decryptToken } from './_crypto.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { platform, postId, encryptedToken } = req.query;
  if (!platform || !postId || typeof postId !== 'string') {
    return res.status(400).json({ error: 'platform and postId are required' });
  }

  if (!encryptedToken || typeof encryptedToken !== 'string') {
    return res.status(200).json({
      source: 'unavailable',
      message: 'Meta account token is not connected.',
      metrics: {
        views: null,
        reach: null,
        likes: null,
        comments: null,
        shares: null,
      },
    });
  }

  try {
    const token = decryptToken(encryptedToken);
    const graphVersion = process.env.META_GRAPH_VERSION || 'v22.0';

    if (platform === 'instagram') {
      const url = `https://graph.facebook.com/${graphVersion}/${postId}/insights?metric=plays,reach,likes,comments,shares&access_token=${encodeURIComponent(token)}`;
      const r = await fetch(url);
      const data = (await r.json()) as {
        data?: Array<{ name: string; values: Array<{ value: number }> }>;
        error?: { message: string };
      };
      if (!r.ok || !data.data) {
        return res.status(200).json({
          source: 'unavailable',
          message: data.error?.message || 'Insights unavailable from Instagram API',
          metrics: { views: null, reach: null, likes: null, comments: null, shares: null },
        });
      }

      const map: Record<string, number | null> = {
        views: null,
        reach: null,
        likes: null,
        comments: null,
        shares: null,
      };
      for (const item of data.data) {
        const val = item.values?.[0]?.value ?? null;
        if (item.name === 'plays') map.views = val;
        if (item.name === 'reach') map.reach = val;
        if (item.name === 'likes') map.likes = val;
        if (item.name === 'comments') map.comments = val;
        if (item.name === 'shares') map.shares = val;
      }

      return res.status(200).json({ source: 'meta_graph_api', metrics: map });
    }

    return res.status(200).json({
      source: 'unavailable',
      message: 'Facebook video insights require page_video_views permission.',
      metrics: { views: null, reach: null, likes: null, comments: null, shares: null },
    });
  } catch (err) {
    return res.status(500).json({
      source: 'unavailable',
      message: err instanceof Error ? err.message : 'Failed to fetch insights',
    });
  }
}
