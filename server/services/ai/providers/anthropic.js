'use strict';

const env = require('../../../config/env');

async function complete({ system, user, maxTokens, timeoutMs }) {
  const base = (env.AI_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '');
  const response = await fetch(`${base}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.AI_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.AI_MODEL,
      max_tokens: maxTokens,
      temperature: 0.2,
      system,
      messages: [{ role: 'user', content: user }],
    }),
    signal: AbortSignal.timeout(Math.max(1000, Number(timeoutMs) || env.AI_TIMEOUT_MS)),
  });
  if (!response.ok) {
    const error = new Error(`AI provider returned ${response.status}`);
    error.statusCode = response.status;
    throw error;
  }
  const data = await response.json();
  return (data?.content || []).map((part) => part.text || '').join('\n');
}

module.exports = { complete };
