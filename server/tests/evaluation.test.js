'use strict';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/noteiq_test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || '0f9a1c2e4b6d8f0a1c3e5b7d9f1a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || '1e3b5d7f9a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b';
process.env.SMTP_HOST = process.env.SMTP_HOST || '127.0.0.1';
process.env.SMTP_USER = process.env.SMTP_USER || 'test';
process.env.SMTP_PASS = process.env.SMTP_PASS || 'test';
process.env.AI_API_KEY = process.env.AI_API_KEY || 'test-key';
process.env.MARKS_PER_QUESTION = '1';
process.env.GRADING_THRESHOLDS = 'A+:90,A:80,B+:70,B:60,C:50,D:40';

const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateTest, evaluateQuestion } = require('../services/evaluation/evaluate');

test('evaluates SCQ, MCQ and NAT answers with backend scoring', () => {
  const result = evaluateTest({
    marksPerQuestion: 1,
    questions: [
      { questionType: 'SCQ', question: 'Q1', options: [{ id: 'A', text: 'A' }, { id: 'B', text: 'B' }], correctAnswers: ['A'], explanation: 'E1' },
      { questionType: 'MCQ', question: 'Q2', options: [{ id: 'A', text: 'A' }, { id: 'B', text: 'B' }, { id: 'C', text: 'C' }], correctAnswers: ['A', 'C'], explanation: 'E2' },
      { questionType: 'NAT', question: 'Q3', expectedAnswer: 10, tolerance: 0.5, explanation: 'E3' },
    ],
  }, [
    { index: 0, answer: 'A' },
    { index: 1, answer: ['C', 'A'] },
    { index: 2, answer: 10.2 },
  ]);
  assert.equal(result.correctAnswersCount, 3);
  assert.equal(result.obtainedMarks, 3);
  assert.equal(result.percentage, 100);
});

test('MCQ uses all-or-nothing scoring and NAT respects tolerance', () => {
  const mcq = evaluateQuestion({ questionType: 'MCQ', correctAnswers: ['A', 'C'] }, ['A'], 1);
  assert.equal(mcq.isCorrect, false);
  const natOk = evaluateQuestion({ questionType: 'NAT', expectedAnswer: 5, tolerance: 0.1 }, 5.05, 1);
  assert.equal(natOk.isCorrect, true);
  const natBad = evaluateQuestion({ questionType: 'NAT', expectedAnswer: 5, tolerance: 0.1 }, 5.2, 1);
  assert.equal(natBad.isCorrect, false);
});

test('grade thresholds are inclusive', () => {
  const result = evaluateTest({ marksPerQuestion: 1, questions: Array.from({ length: 10 }, (_, i) => ({ questionType: 'SCQ', question: `Q${i}`, options: [{ id: 'A', text: 'A' }], correctAnswers: ['A'], explanation: 'E' })) }, Array.from({ length: 9 }, (_, i) => ({ index: i, answer: 'A' })));
  assert.equal(result.percentage, 90);
  assert.equal(result.grade, 'A+');
});
