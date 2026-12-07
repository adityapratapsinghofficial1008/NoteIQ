'use strict';

const env = require('../../../config/env');

function getProvider() {
  switch (env.AI_PROVIDER) {
    case 'anthropic': return require('./anthropic');
    case 'ollama': return require('./ollama');
    case 'groq': return require('./groq');
    case 'mistral': return require('./mistral');
    case 'openai-compatible':
    default: return require('./openaiCompatible');
  }
}

module.exports = { getProvider };
