import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI, Type } from '@google/genai';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '15mb',
    },
  },
};

interface AnalyzeBody {
  videoId: string;
  fileName: string;
  durationSec?: number;
  width?: number;
  height?: number;
  frames?: string[]; // base64 JPEG data URLs sampled from video
  userNotes?: string;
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
    const body = req.body as AnalyzeBody;
    if (!body?.videoId || !body?.fileName) {
      return res.status(400).json({ error: 'Missing required videoId or fileName' });
    }

    const modelName = body.model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const ai = new GoogleGenAI({ apiKey });

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (Array.isArray(body.frames) && body.frames.length > 0) {
      for (const frame of body.frames.slice(0, 6)) {
        const base64 = frame.includes(',') ? frame.split(',')[1] : frame;
        if (base64) {
          parts.push({
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64,
            },
          });
        }
      }
    }

    const promptText = `You are an expert AI video analyst for a social media automation platform (ViralFlow AI).
Analyze the provided video frames and metadata accurately.
CRITICAL RULE: Do NOT invent facts, spoken words, or details that are not visible in the frames or provided in metadata. If audio/speech is not available or something cannot be determined from the frames, explicitly state "Uncertain" or list it in the uncertainties array.

Video Metadata:
- File name: ${body.fileName}
- Duration: ${body.durationSec ? `${Math.round(body.durationSec)}s` : 'Unknown'}
- Resolution: ${body.width && body.height ? `${body.width}x${body.height}` : 'Unknown'}
- Frames provided: ${body.frames?.length || 0}
${body.userNotes ? `- Creator context: ${body.userNotes}` : ''}

Return a strictly valid JSON object matching the schema.`;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: modelName,
      contents: parts,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            mainSubject: { type: Type.STRING },
            objectsAndPeople: { type: Type.ARRAY, items: { type: Type.STRING } },
            mainActivities: { type: Type.ARRAY, items: { type: Type.STRING } },
            importantScenes: { type: Type.ARRAY, items: { type: Type.STRING } },
            spokenLanguage: { type: Type.STRING },
            spokenTranscript: { type: Type.STRING },
            onScreenText: { type: Type.STRING },
            category: { type: Type.STRING },
            topic: { type: Type.STRING },
            toneAndMood: { type: Type.STRING },
            targetAudience: { type: Type.STRING },
            contentNiche: { type: Type.STRING },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            bestSocialAngle: { type: Type.STRING },
            uncertainties: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'summary',
            'mainSubject',
            'objectsAndPeople',
            'mainActivities',
            'importantScenes',
            'spokenLanguage',
            'spokenTranscript',
            'onScreenText',
            'category',
            'topic',
            'toneAndMood',
            'targetAudience',
            'contentNiche',
            'keywords',
            'bestSocialAngle',
            'uncertainties',
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return res.status(502).json({ error: 'Empty response from Gemini API' });
    }

    const parsed = JSON.parse(rawText);

    return res.status(200).json({
      id: `analysis_${body.videoId}_${Date.now()}`,
      videoId: body.videoId,
      ...parsed,
      analyzedAt: new Date().toISOString(),
      modelUsed: modelName,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown Gemini analysis error';
    return res.status(500).json({ error: 'ANALYSIS_FAILED', message });
  }
}
