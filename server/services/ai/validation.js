'use strict';

const { z } = require('zod');
const { cleanText, normalizeQuestion, stripMarkdownFence } = require('../../utils/sanitize');

const optionSchema = z.object({
  id: z.string().trim().toUpperCase().regex(/^[A-F]$/),
  text: z.string().trim().min(1).max(500).transform(cleanText),
}).strict();

const responseSchema = z.object({
  questions: z.array(z.object({
    questionType: z.enum(['SCQ', 'MCQ', 'NAT']),
    question: z.string().trim().min(10).max(2000).transform(cleanText),
    explanation: z.string().trim().min(10).max(1500).transform(cleanText),
    options: z.array(optionSchema).min(2).max(6).optional(),
    correctAnswers: z.array(z.string().trim().toUpperCase().regex(/^[A-F]$/)).max(6).optional(),
    expectedAnswer: z.number().finite().optional(),
    tolerance: z.number().finite().min(0).max(1000000).optional(),
    unit: z.string().trim().max(30).optional(),
  }).strict()).max(12),
}).strict();

function parseAIResponse(raw) {
  let json;
  try {
    json = JSON.parse(stripMarkdownFence(raw));
  } catch {
    return null;
  }
  const result = responseSchema.safeParse(json);
  if (!result.success) return null;
  return result.data.questions;
}

function validateQuestions(questions, allowedTypes, seenQuestions, tolerance) {
  const accepted = [];
  for (const item of questions) {
    if (!allowedTypes.includes(item.questionType)) continue;
    const key = normalizeQuestion(item.question);
    if (!key || seenQuestions.has(key)) continue;

    let normalized;
    if (item.questionType === 'NAT') {
      if (typeof item.expectedAnswer !== 'number' || !Number.isFinite(item.expectedAnswer)) continue;
      normalized = {
        questionType: 'NAT',
        question: item.question,
        expectedAnswer: item.expectedAnswer,
        tolerance: item.tolerance ?? tolerance,
        unit: cleanText(item.unit || '').slice(0, 30),
        explanation: item.explanation,
      };
    } else {
      if (!item.options || !item.correctAnswers) continue;
      if (item.options.length !== 4) continue;
      const ids = item.options.map((option) => option.id);
      if (new Set(ids).size !== ids.length) continue;
      if (ids.some((id) => !['A', 'B', 'C', 'D'].includes(id))) continue;
      const texts = item.options.map((option) => normalizeQuestion(option.text));
      if (texts.some((text) => !text)) continue;
      if (new Set(texts).size !== texts.length) continue;
      const answers = [...new Set(item.correctAnswers)];
      if (answers.some((answer) => !ids.includes(answer))) continue;
      if (item.questionType === 'SCQ' && answers.length !== 1) continue;
      if (item.questionType === 'MCQ' && answers.length < 2) continue;
      normalized = {
        questionType: item.questionType,
        question: item.question,
        options: item.options.map((option) => ({ id: option.id, text: option.text })),
        correctAnswers: answers,
        explanation: item.explanation,
      };
    }
    seenQuestions.add(key);
    accepted.push(normalized);
  }
  return accepted;
}

module.exports = { parseAIResponse, validateQuestions, responseSchema };
