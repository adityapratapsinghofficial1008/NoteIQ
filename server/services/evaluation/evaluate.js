'use strict';

const { gradeFor } = require('./grading');

function isBlank(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function normalizeAnswerList(value) {
  const values = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
  return [...new Set(values.map((item) => String(item).trim().toUpperCase()).filter(Boolean))].sort();
}

function evaluateQuestion(question, submitted, marksPerQuestion) {
  const unanswered = isBlank(submitted);
  let isCorrect = false;
  let submittedDisplay = null;
  let correctDisplay = null;

  if (question.questionType === 'NAT') {
    const numeric = typeof submitted === 'number' ? submitted : Number(String(submitted ?? '').trim());
    const expected = Number(question.expectedAnswer);
    const tolerance = Number(question.tolerance ?? 0.01);
    isCorrect = !unanswered && Number.isFinite(numeric) && Math.abs(numeric - expected) <= tolerance + 1e-9;
    submittedDisplay = unanswered ? null : numeric;
    correctDisplay = expected;
  } else {
    const chosen = normalizeAnswerList(submitted);
    const correct = normalizeAnswerList(question.correctAnswers);
    isCorrect = !unanswered && chosen.length === correct.length && chosen.every((id, index) => id === correct[index]);
    submittedDisplay = unanswered ? null : chosen;
    correctDisplay = correct;
  }

  return { isCorrect, isUnanswered: unanswered, obtainedMarks: isCorrect ? Number(marksPerQuestion) : 0, submittedDisplay, correctDisplay };
}

function evaluateTest(test, submittedAnswers) {
  const answerMap = new Map();
  for (const item of submittedAnswers || []) {
    if (Number.isInteger(item.index) && item.index >= 0 && item.index < test.questions.length) {
      answerMap.set(item.index, item.answer);
    }
  }

  let correct = 0;
  let unanswered = 0;
  let obtained = 0;
  const snapshots = [];

  test.questions.forEach((question, index) => {
    const result = evaluateQuestion(question, answerMap.get(index), test.marksPerQuestion);
    if (result.isCorrect) correct += 1;
    if (result.isUnanswered) unanswered += 1;
    obtained += result.obtainedMarks;
    snapshots.push({
      index,
      questionType: question.questionType,
      question: question.question,
      options: question.options ? question.options.map((option) => ({ id: option.id, text: option.text })) : undefined,
      submittedAnswer: result.submittedDisplay,
      correctAnswer: result.correctDisplay,
      explanation: question.explanation,
      isCorrect: result.isCorrect,
      isUnanswered: result.isUnanswered,
      obtainedMarks: result.obtainedMarks,
    });
  });

  const totalQuestions = test.questions.length;
  const totalMarks = Number((totalQuestions * test.marksPerQuestion).toFixed(2));
  const obtainedMarks = Number(obtained.toFixed(2));
  const percentage = totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : 0;

  return {
    totalQuestions,
    correctAnswersCount: correct,
    incorrectAnswersCount: totalQuestions - correct - unanswered,
    unansweredCount: unanswered,
    totalMarks,
    obtainedMarks,
    percentage,
    grade: gradeFor(percentage),
    snapshots,
    submittedAnswers: snapshots.map((item) => ({ index: item.index, answer: item.submittedAnswer })),
  };
}

module.exports = { evaluateTest, evaluateQuestion };
