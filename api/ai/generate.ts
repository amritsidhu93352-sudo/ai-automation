import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';

interface GenerateBody {
  videoId: string;
  analysis: Record<string, unknown>;
  style?: string;
  language?: string;
  action?: 'all' | 'title' | 'caption' | 'hashtags' | 'ideas' | 'improve_hook' | 'shorten';
  currentContent?: {
    selectedTitle?: string;
    instagramHook?: string;
    instagramCaption?: string;
    facebookDescription?: string;
  };
  model?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_NOT_CONFIGURED',
      message:
        'Google Gemini API key is not configured on the server. Add GEMINI_API_KEY to your Vercel Environment Variables or .env.local.',
    });
  }

  try {
    const body = req.body as GenerateBody;
    if (!body?.videoId || !body?.analysis) {
      return res.status(400).json({ error: 'Missing required videoId or analysis' });
    }

    const style = body.style || 'viral_hook';
    const language = body.language || 'English';
    const action = body.action || 'all';
    const modelName = body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are a senior social media strategist for ViralFlow AI.
Generate platform-optimized social media content based STRICTLY on the verified video analysis below.
Do NOT invent claims that contradict the analysis.

Style: ${style}
Language: ${language} (Note: If Hinglish, use natural conversational Hindi+English in Latin script; if Hindi, use natural Hindi; if Punjabi, use natural Punjabi; if English, use crisp modern English).
Requested Action: ${action}

Video Analysis:
${JSON.stringify(body.analysis, null, 2)}

${body.currentContent ? `Current Content (for refinement/shortening/hook improvement):\n${JSON.stringify(body.currentContent, null, 2)}` : ''}

Requirements:
1. titles: 5 distinct, attention-grabbing, natural titles relevant to the video.
2. instagramHook: A punchy opening line (first 1-2 lines before "...more").
3. instagramCaption: Engaging, concise Instagram Reels description with natural keywords (do NOT include hashtags here).
4. instagramCta: A clear call-to-action (e.g., save, share, comment).
5. facebookDescription: A SEPARATE Facebook-optimized description (more conversational/story-driven for Facebook audiences, NOT a copy-paste of Instagram).
6. hashtags: Organized into broad (3-5), niche (4-6), and topicSpecific (4-6). Every hashtag must start with # and have no spaces. Avoid spammy or repetitive tags.`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titles: { type: Type.ARRAY, items: { type: Type.STRING } },
            instagramHook: { type: Type.STRING },
            instagramCaption: { type: Type.STRING },
            instagramCta: { type: Type.STRING },
            facebookDescription: { type: Type.STRING },
            hashtags: {
              type: Type.OBJECT,
              properties: {
                broad: { type: Type.ARRAY, items: { type: Type.STRING } },
                niche: { type: Type.ARRAY, items: { type: Type.STRING } },
                topicSpecific: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['broad', 'niche', 'topicSpecific'],
            },
          },
          required: [
            'titles',
            'instagramHook',
            'instagramCaption',
            'instagramCta',
            'facebookDescription',
            'hashtags',
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return res.status(502).json({ error: 'Empty response from Gemini API' });
    }

    const parsed = JSON.parse(rawText);
    const allHashtags = [
      ...(parsed.hashtags?.broad || []),
      ...(parsed.hashtags?.niche || []),
      ...(parsed.hashtags?.topicSpecific || []),
    ];

    return res.status(200).json({
      id: `captions_${body.videoId}_${Date.now()}`,
      videoId: body.videoId,
      style,
      language,
      titles: parsed.titles || [],
      selectedTitle: parsed.titles?.[0] || '',
      instagramHook: parsed.instagramHook || '',
      instagramCaption: parsed.instagramCaption || '',
      instagramCta: parsed.instagramCta || '',
      facebookDescription: parsed.facebookDescription || '',
      hashtags: parsed.hashtags || { broad: [], niche: [], topicSpecific: [] },
      selectedHashtags: allHashtags,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown Gemini generation error';
    return res.status(500).json({ error: 'GENERATION_FAILED', message });
  }
}
