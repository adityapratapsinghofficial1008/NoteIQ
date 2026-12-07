'use strict';

const env = require('../../config/env');
const ApiError = require('../../utils/apiError');
const logger = require('../../utils/logger');
const { getProvider } = require('./providers');
const { SYSTEM_PROMPT, buildUserPrompt } = require('./prompt');
const { parseAIResponse, validateQuestions } = require('./validation');
const { normalizeQuestion } = require('../../utils/sanitize');

const BATCH_SIZE = 10;
const MIN_CALL_MS = 1000;

function buildTypePlan(types, count) {
  const plan = [];
  for (let i = 0; i < count; i += 1) plan.push(types[i % types.length]);
  return plan;
}

function timeLeft(deadline) {
  return deadline - Date.now();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(error) {
  const status = Number(error?.statusCode);
  if (!status) return true; // network errors, timeouts
  return status === 429 || status >= 500;
}

function addSeen(seen, questions) {
  for (const question of questions) seen.add(normalizeQuestion(question.question));
}

async function askForBatch({ chunk, testName, types, count, tolerance, seen, deadline }) {
  const provider = getProvider();
  const attempts = Math.max(1, env.AI_MAX_RETRIES + 1);
  let best = [];
  let bestSeen = new Set(seen);

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const left = timeLeft(deadline);
    if (left < MIN_CALL_MS) {
      throw ApiError.internal('Question generation took too long. Please try again with a shorter document.');
    }
    try {
      const raw = await provider.complete({
        system: SYSTEM_PROMPT,
        user: buildUserPrompt({ testName, types, count: count + 2, context: chunk, tolerance }),
        maxTokens: Math.min(4000, 350 + count * 220),
        timeoutMs: Math.min(env.AI_TIMEOUT_MS, left),
      });
      const parsed = parseAIResponse(raw);
      if (!parsed) {
        logger.warn('AI returned an unparseable response', { attempt: attempt + 1 });
        continue;
      }
      const provisional = new Set(seen);
      const accepted = validateQuestions(parsed, types, provisional, tolerance);
      if (accepted.length > best.length) {
        best = accepted;
        bestSeen = provisional;
      }
      if (best.length >= count) break;
    } catch (error) {
      if (!isRetryable(error)) {
        logger.warn('AI provider rejected the request', { attempt: attempt + 1, status: error?.statusCode });
        throw ApiError.internal('The AI provider rejected the request. Check the provider configuration and try again.');
      }
      if (attempt === attempts - 1) {
        logger.warn('AI generation attempts exhausted', { attempts, status: error?.statusCode });
        throw ApiError.internal('The AI service could not generate questions right now. Please try again.');
      }
      const backoff = Math.min(4000, 400 * (2 ** attempt)) + Math.floor(Math.random() * 250);
      if (timeLeft(deadline) <= backoff) {
        throw ApiError.internal('Question generation took too long. Please try again with a shorter document.');
      }
      await sleep(backoff);
    }
  }
  return { questions: best, seen: bestSeen };
}

async function generateQuestions({ chunks, testName, questionTypes, questionCount, tolerance }) {
  const provider = getProvider();
  if (!provider) throw ApiError.internal('No AI provider is configured.');

  const deadline = Date.now() + env.AI_MAX_REQUEST_MS;
  const plan = buildTypePlan(questionTypes, questionCount);
  const batches = [];
  for (let i = 0; i < plan.length; i += BATCH_SIZE) batches.push(plan.slice(i, i + BATCH_SIZE));

  let seen = new Set();
  const collected = [];
  for (let index = 0; index < batches.length; index += 1) {
    const batchTypes = batches[index];
    const types = [...new Set(batchTypes)];
    const chunk = chunks[index % chunks.length];
    const result = await askForBatch({
      chunk, testName, types, count: batchTypes.length, tolerance, seen, deadline,
    });
    collected.push(...result.questions.slice(0, batchTypes.length));
    seen = new Set();
    addSeen(seen, collected);
  }

  // Guarantee the requested type mix. Generate missing types before slicing.
  const plannedCounts = questionTypes.reduce((acc, type) => {
    acc[type] = plan.filter((item) => item === type).length;
    return acc;
  }, {});
  const collectedCounts = collected.reduce((acc, question) => {
    acc[question.questionType] = (acc[question.questionType] || 0) + 1;
    return acc;
  }, {});

  for (const type of questionTypes) {
    let needed = (plannedCounts[type] || 0) - (collectedCounts[type] || 0);
    while (needed > 0) {
      const result = await askForBatch({
        chunk: chunks[0],
        testName,
        types: [type],
        count: Math.min(needed, BATCH_SIZE),
        tolerance,
        seen,
        deadline,
      });
      const next = result.questions.find((question) => question.questionType === type);
      if (!next) break;
      collected.push(next);
      addSeen(seen, [next]);
      needed -= 1;
    }
  }

  if (collected.length < questionCount) {
    throw ApiError.internal('The AI provider could not generate enough valid questions from this document. Try a document with more distinct content or a different model.');
  }

  // Build from the requested plan first, then fill any remaining slots.
  const pools = { SCQ: [], MCQ: [], NAT: [] };
  for (const question of collected) pools[question.questionType].push(question);

  const final = [];
  for (const type of plan) {
    if (final.length >= questionCount) break;
    if (pools[type].length) final.push(pools[type].shift());
  }
  if (final.length < questionCount) {
    for (const type of ['SCQ', 'MCQ', 'NAT']) {
      while (pools[type].length && final.length < questionCount) final.push(pools[type].shift());
    }
  }

  return final;
}

module.exports = { generateQuestions, buildTypePlan };
