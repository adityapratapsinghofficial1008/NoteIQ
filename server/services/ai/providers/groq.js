'use strict';

const env = require('../../../config/env');

async function complete({ system, user, maxTokens, timeoutMs }) {
  const base = (env.AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.AI_MODEL,
      temperature: 0.2,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
    signal: AbortSignal.timeout(Math.max(1000, Number(timeoutMs) || env.AI_TIMEOUT_MS)),
  });
  if (!response.ok) {
    const error = new Error(`AI provider returned ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '';
}

module.exports = { complete };
