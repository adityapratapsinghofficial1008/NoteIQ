'use strict';

const env = require('../../../config/env');

async function complete({ system, user, maxTokens, timeoutMs }) {
  const base = (env.AI_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
  const response = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: env.AI_MODEL,
      stream: false,
      options: { temperature: 0.2, num_predict: maxTokens },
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
  return data?.message?.content || '';
}

module.exports = { complete };
