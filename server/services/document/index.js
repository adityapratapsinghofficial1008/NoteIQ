'use strict';

const fs = require('node:fs/promises');
const env = require('../../config/env');
const ApiError = require('../../utils/apiError');
const { validateDocument } = require('./validate');
const { extractText } = require('./extract');
const { chunkText } = require('./chunk');

async function removeTemporaryFile(filePath) {
  if (!filePath) return;
  await fs.unlink(filePath).catch(() => {});
}

async function processDocument(filePath, extension, _testName) {
  await validateDocument(filePath, extension);
  let text = await extractText(filePath, extension);
  if (text.length > env.MAX_EXTRACTED_CHARS) text = text.slice(0, env.MAX_EXTRACTED_CHARS);
  if (text.length < env.MIN_EXTRACTED_CHARS) {
    throw ApiError.badRequest('We could not extract enough readable text from this document. Try a clearer file with selectable text.');
  }
  const chunks = chunkText(text, Math.min(9000, env.AI_MAX_INPUT_CHARS));
  return {
    text,
    chunks,
    stats: { extractedCharacters: text.length, chunksUsed: chunks.length },
  };
}

module.exports = { processDocument, removeTemporaryFile };
