'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAIResponse, validateQuestions } = require('../services/ai/validation');

test('parses fenced structured AI responses', () => {
  const raw = '```json\n{"questions":[{"questionType":"SCQ","question":"What is photosynthesis in plants?","options":[{"id":"A","text":"Light to chemical energy"},{"id":"B","text":"Heat to light"},{"id":"C","text":"Water to soil"},{"id":"D","text":"None"}],"correctAnswers":["A"],"explanation":"Photosynthesis converts light into chemical energy."}]}\n```';
  const parsed = parseAIResponse(raw);
  assert.ok(parsed);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].questionType, 'SCQ');
});

test('rejects malformed responses', () => {
  assert.equal(parseAIResponse('not json'), null);
  assert.equal(parseAIResponse('{"questions":[{"questionType":"SCQ"}]}'), null);
});

test('drops invalid questions and duplicates', () => {
  const seen = new Set();
  const accepted = validateQuestions([
    {
      questionType: 'SCQ',
      question: 'What does chlorophyll absorb during photosynthesis?',
      options: [{ id: 'A', text: 'Light' }, { id: 'B', text: 'Sound' }, { id: 'C', text: 'Heat' }, { id: 'D', text: 'Gravity' }],
      correctAnswers: ['A'],
      explanation: 'Chlorophyll absorbs light energy.',
    },
    {
      questionType: 'SCQ',
      question: 'What does chlorophyll absorb during photosynthesis?',
      options: [{ id: 'A', text: 'Light' }, { id: 'B', text: 'Sound' }, { id: 'C', text: 'Heat' }, { id: 'D', text: 'Gravity' }],
      correctAnswers: ['A'],
      explanation: 'Duplicate should be dropped.',
    },
    {
      questionType: 'MCQ',
      question: 'Which are outputs related to photosynthesis process?',
      options: [{ id: 'A', text: 'Oxygen' }, { id: 'B', text: 'Glucose' }, { id: 'C', text: 'Plastic' }, { id: 'D', text: 'Metal' }],
      correctAnswers: ['A'],
      explanation: 'Invalid because MCQ needs at least 2 answers.',
    },
  ], ['SCQ', 'MCQ', 'NAT'], seen, 0.01);
  assert.equal(accepted.length, 1);
  assert.equal(accepted[0].questionType, 'SCQ');
});
