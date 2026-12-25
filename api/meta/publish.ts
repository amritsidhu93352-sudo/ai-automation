import type { VercelRequest, VercelResponse } from '@vercel/node';
import { decryptToken } from './_crypto.js';

interface PublishRequest {
  platform: 'instagram' | 'facebook';
  accountId: string;
  encryptedToken?: string;
  videoUrl: string;
  caption: string;
  title?: string;
  idempotencyKey: string;
}

const processedKeys = new Map<string, { platformPostId: string; publishedAt: string }>();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const graphVersion = process.env.META_GRAPH_VERSION || 'v22.0';
  const body = req.body as PublishRequest;

  if (!body?.platform || !body?.accountId || !body?.videoUrl || !body?.idempotencyKey) {
    return res.status(400).json({
      error: 'INVALID_REQUEST',
      message: 'platform, accountId, videoUrl, and idempotencyKey are required.',
    });
  }

  // Idempotency guard
  const existing = processedKeys.get(body.idempotencyKey);
  if (existing) {
    return res.status(200).json({ ...existing, deduplicated: true });
  }

  // Meta Graph API requires a publicly reachable HTTPS video URL (not blob: or localhost)
  if (!body.videoUrl.startsWith('https://')) {
    return res.status(422).json({
      error: 'PUBLIC_VIDEO_URL_REQUIRED',
      message:
        'Meta Graph API requires a publicly accessible HTTPS video URL (e.g. Firebase Cloud Storage download URL). Local browser blob URLs cannot be fetched by Meta servers.',
    });
  }

  // Resolve encrypted token from body or HttpOnly cookie
  let encryptedToken = body.encryptedToken;
  if (!encryptedToken && req.headers.cookie) {
    const match = req.headers.cookie.match(/vf_meta_accounts=([^;]+)/);
    if (match) {
      try {
        const parsed = JSON.parse(Buffer.from(match[1], 'base64url').toString('utf8')) as Array<{
          accountId: string;
          platform: string;
          encryptedToken?: string;
        }>;
        const found = parsed.find(
          (a) => a.accountId === body.accountId && a.platform === body.platform
        );
        encryptedToken = found?.encryptedToken;
      } catch {
        // ignore cookie parse error
      }
    }
  }

  if (!encryptedToken) {
    return res.status(401).json({
      error: 'ACCOUNT_NOT_AUTHENTICATED',
      message:
        'No valid Meta access token found for this account. Please connect your Instagram/Facebook account via OAuth in Accounts.',
    });
  }

  try {
    const accessToken = decryptToken(encryptedToken);

    if (body.platform === 'instagram') {
      // Step 1: Create Reels Media Container
      const createRes = await fetch(
        `https://graph.facebook.com/${graphVersion}/${body.accountId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_type: 'REELS',
            video_url: body.videoUrl,
            caption: body.caption,
            access_token: accessToken,
          }),
        }
      );

      const createData = (await createRes.json()) as {
        id?: string;
        error?: { message: string; code?: number };
      };
      if (!createRes.ok || !createData.id) {
        return res.status(502).json({
          error: 'IG_CONTAINER_FAILED',
          message: createData.error?.message || 'Failed to create Instagram Reels container.',
        });
      }

      const containerId = createData.id;

      // Step 2: Poll container status until FINISHED (max 10 checks)
      let statusCode = 'IN_PROGRESS';
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        const statusRes = await fetch(
          `https://graph.facebook.com/${graphVersion}/${containerId}?fields=status_code,status&access_token=${encodeURIComponent(accessToken)}`
        );
        const statusData = (await statusRes.json()) as { status_code?: string; status?: string };
        statusCode = statusData.status_code || 'IN_PROGRESS';
        if (statusCode === 'FINISHED') break;
        if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
          return res.status(502).json({
            error: 'IG_PROCESSING_FAILED',
            message: `Instagram media processing failed with status: ${statusCode}`,
          });
        }
      }

      if (statusCode !== 'FINISHED') {
        return res.status(202).json({
          status: 'processing',
          containerId,
          message: 'Instagram is still processing the video container. Retry publish shortly.',
        });
      }

      // Step 3: Publish container
      const pubRes = await fetch(
        `https://graph.facebook.com/${graphVersion}/${body.accountId}/media_publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: containerId,
            access_token: accessToken,
          }),
        }
      );

      const pubData = (await pubRes.json()) as { id?: string; error?: { message: string } };
      if (!pubRes.ok || !pubData.id) {
        return res.status(502).json({
          error: 'IG_PUBLISH_FAILED',
          message: pubData.error?.message || 'Failed to publish Instagram Reel.',
        });
      }

      const result = {
        platformPostId: pubData.id,
        publishedAt: new Date().toISOString(),
      };
      processedKeys.set(body.idempotencyKey, result);
      return res.status(200).json(result);
    }

    // Facebook Page Video Publish
    const fbRes = await fetch(
      `https://graph.facebook.com/${graphVersion}/${body.accountId}/videos`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_url: body.videoUrl,
          title: body.title || '',
          description: body.caption,
          access_token: accessToken,
        }),
      }
    );

    const fbData = (await fbRes.json()) as { id?: string; error?: { message: string } };
    if (!fbRes.ok || !fbData.id) {
      return res.status(502).json({
        error: 'FB_PUBLISH_FAILED',
        message: fbData.error?.message || 'Failed to publish Facebook Page video.',
      });
    }

    const result = {
      platformPostId: fbData.id,
      publishedAt: new Date().toISOString(),
    };
    processedKeys.set(body.idempotencyKey, result);
    return res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Publishing error';
    return res.status(500).json({ error: 'PUBLISH_ERROR', message });
  }
}
