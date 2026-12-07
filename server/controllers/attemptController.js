'use strict';

const Test = require('../models/Test');
const Attempt = require('../models/Attempt');
const ApiError = require('../utils/apiError');
const { success } = require('../utils/apiResponse');
const { evaluateTest } = require('../services/evaluation/evaluate');

async function submit(req, res) {
  const { testId } = req.params;
  const test = await Test.findOne({ _id: testId, userId: req.user.id }).lean();
  if (!test) throw ApiError.notFound('Test not found.');

  const already = await Attempt.findOne({ testId, userId: req.user.id }).lean();
  if (already) return success(res, 200, 'This test has already been submitted.', { result: Attempt.toClientPayload(already) });

  const evaluation = evaluateTest(test, req.body.answers);
  const result = {
    userId: req.user.id,
    testId: test._id,
    testName: test.testName,
    submittedAnswers: evaluation.submittedAnswers,
    totalQuestions: evaluation.totalQuestions,
    correctAnswersCount: evaluation.correctAnswersCount,
    incorrectAnswersCount: evaluation.incorrectAnswersCount,
    unansweredCount: evaluation.unansweredCount,
    obtainedMarks: evaluation.obtainedMarks,
    totalMarks: evaluation.totalMarks,
    percentage: evaluation.percentage,
    grade: evaluation.grade,
    answers: evaluation.snapshots,
  };

  let attempt;
  try {
    attempt = await Attempt.create(result);
  } catch (error) {
    if (error.code === 11000) {
      const existing = await Attempt.findOne({ testId, userId: req.user.id }).lean();
      if (existing) return success(res, 200, 'This test has already been submitted.', { result: Attempt.toClientPayload(existing) });
    }
    throw error;
  }
  return success(res, 201, 'Test submitted successfully.', { result: Attempt.toClientPayload(attempt) });
}

async function listAttempts(req, res) {
  const { page, limit } = req.query;
  const filter = { userId: req.user.id };
  const [attempts, total] = await Promise.all([
    Attempt.find(filter)
      .select('testId testName correctAnswersCount incorrectAnswersCount unansweredCount obtainedMarks totalMarks percentage grade submittedAt')
      .sort({ submittedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Attempt.countDocuments(filter),
  ]);
  const items = attempts.map((attempt) => ({
    id: attempt._id.toString(),
    testId: attempt.testId.toString(),
    testName: attempt.testName,
    submittedAt: attempt.submittedAt,
    totalQuestions: attempt.correctAnswersCount + attempt.incorrectAnswersCount + attempt.unansweredCount,
    correctAnswersCount: attempt.correctAnswersCount,
    incorrectAnswersCount: attempt.incorrectAnswersCount,
    unansweredCount: attempt.unansweredCount,
    obtainedMarks: attempt.obtainedMarks,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    grade: attempt.grade,
  }));
  return success(res, 200, undefined, {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

async function getAttempt(req, res) {
  const attempt = await Attempt.findOne({ _id: req.params.attemptId, userId: req.user.id }).lean();
  if (!attempt) throw ApiError.notFound('Result not found.');
  return success(res, 200, undefined, { result: Attempt.toClientPayload(attempt) });
}

module.exports = { submit, listAttempts, getAttempt };
