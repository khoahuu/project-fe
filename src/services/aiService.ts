export interface AiRequest {
  message: string;
  userId?: number;
  fileId?: string;
}

export interface AiResponse {
  reply: string;
}

// Simple frontend adapter that posts to a backend AI endpoint by default.
// Optionally, for quick local/dev setups only, it can call OpenRouter directly
// if `VITE_OPENROUTER_DIRECT` is set to 'true' and `VITE_OPENROUTER_API_KEY` is provided.
// WARNING: embedding API keys in frontend builds is a security risk. Use only
// for development or trusted internal deployments. Prefer routing requests
// through a backend that keeps secrets server-side.
const DEFAULT_AI_URL = typeof import.meta !== 'undefined' && import.meta.env && (import.meta.env.VITE_AI_URL as string)
  ? (import.meta.env.VITE_AI_URL as string)
  : 'http://localhost:8080/api/ai/chat';

const OPENROUTER_DIRECT = typeof import.meta !== 'undefined' && import.meta.env && (import.meta.env.VITE_OPENROUTER_DIRECT as string) === 'true';
const OPENROUTER_API_KEY = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.VITE_OPENROUTER_API_KEY as string) : undefined;
const OPENROUTER_MODEL = typeof import.meta !== 'undefined' && import.meta.env && (import.meta.env.VITE_OPENROUTER_MODEL as string)
  ? (import.meta.env.VITE_OPENROUTER_MODEL as string)
  : 'google/gemini-2.0-flash-exp:free';
const OPENROUTER_REFERER = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.VITE_OPENROUTER_REFERER as string) : undefined;
const OPENROUTER_TITLE = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env.VITE_OPENROUTER_TITLE as string) : undefined;

async function callOpenRouterDirect(message: string): Promise<string> {
  if (!OPENROUTER_API_KEY) {
    throw new Error('VITE_OPENROUTER_API_KEY is not set');
  }

  const url = 'https://openrouter.ai/api/v1/chat/completions';
  const payload = {
    model: OPENROUTER_MODEL,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: message },
        ],
      },
    ],
  };

  const headers: Record<string, string> = {
    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
  };
  if (OPENROUTER_REFERER) headers['HTTP-Referer'] = OPENROUTER_REFERER;
  if (OPENROUTER_TITLE) headers['X-Title'] = OPENROUTER_TITLE;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(`OpenRouter returned ${res.status}: ${bodyText}`);
  }

  const data = await res.json();

  // Parse response: OpenRouter returns choices[].message.content which can be
  // an array of parts (text or image_url). We'll join text parts and append image URLs.
  const choice = data?.choices && data.choices[0];
  const content = choice?.message?.content || choice?.message || data?.output || null;

  if (!content) return '';

  let parts: any[] = [];

  // content might already be array or an object with 'content' array
  if (Array.isArray(content)) {
    parts = content;
  } else if (Array.isArray(content.content)) {
    parts = content.content;
  } else if (typeof content === 'string') {
    return content;
  }

  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.type === 'text' && part.text) out.push(part.text);
    else if (part.type === 'image_url' && part.image_url && part.image_url.url) out.push(`[Image] ${part.image_url.url}`);
    else if (part.type === 'image' && part.url) out.push(`[Image] ${part.url}`);
    else if (typeof part === 'string') out.push(part);
  }

  return out.join('\n\n');
}

export const aiService = {
  getResponse: async (message: string, userId?: number, fileId?: string): Promise<string> => {
    // If configured for direct OpenRouter usage, use it.
    if (OPENROUTER_DIRECT) {
      return await callOpenRouterDirect(message);
    }

    try {
      const payload: AiRequest = { message, userId, fileId };
      const url = DEFAULT_AI_URL;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`AI backend returned ${res.status}`);
      }

      const data: AiResponse | any = await res.json();
      return data.reply || data.response || '';
    } catch (err) {
      throw err;
    }
  },
};
