'use strict';

const path = require('node:path');
const Test = require('../models/Test');
const Attempt = require('../models/Attempt');
const ApiError = require('../utils/apiError');
const { success } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const env = require('../config/env');
const { processDocument, removeTemporaryFile } = require('../services/document');
const { generateQuestions } = require('../services/ai/generate');

const DEFAULT_TOLERANCE = 0.01;

async function generate(req, res) {
  if (!req.file) throw ApiError.badRequest('Please select a document to upload.');
  const { testName, questionCount, questionTypes, idempotencyKey } = req.body;
  const userId = req.user.id;

  const existing = await Test.findOne({ userId, idempotencyKey }).lean();
  if (existing) {
    await removeTemporaryFile(req.file.path);
    return success(res, 200, 'This test was already generated.', { test: Test.toClientPayload(existing) });
  }

  const extension = path.extname(req.file.originalname || '').toLowerCase();
  let context;
  try {
    context = await processDocument(req.file.path, extension, testName);
  } finally {
    await removeTemporaryFile(req.file.path);
  }

  const questions = await generateQuestions({
    chunks: context.chunks,
    testName,
    questionTypes,
    questionCount,
    tolerance: DEFAULT_TOLERANCE,
  });

  let test;
  try {
    test = await Test.create({
      userId,
      testName,
      originalFileName: path.basename(req.file.originalname || 'document').slice(0, 255),
      documentType: extension.slice(1).toUpperCase(),
      questionCount,
      selectedQuestionTypes: questionTypes,
      marksPerQuestion: env.MARKS_PER_QUESTION,
      questions,
      idempotencyKey,
      extraction: { characters: context.stats.extractedCharacters, chunksUsed: context.stats.chunksUsed },
    });
  } catch (error) {
    if (error.code === 11000) {
      const duplicate = await Test.findOne({ userId, idempotencyKey }).lean();
      if (duplicate) return success(res, 200, 'This test was already generated.', { test: Test.toClientPayload(duplicate) });
    }
    throw error;
  }

  logger.info('Test generated', { userId, testId: test._id.toString(), questionCount, documentType: extension });
  return success(res, 201, 'Your practice test is ready.', { test: Test.toClientPayload(test) });
}

async function listTests(req, res) {
  const { page, limit } = req.query;
  const userId = req.user.id;
  const filter = { userId };
  const [tests, total] = await Promise.all([
    Test.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Test.countDocuments(filter),
  ]);
  const ids = tests.map((test) => test._id);
  const attempts = await Attempt.find({ userId, testId: { $in: ids } }).lean();
  const attemptByTest = new Map(attempts.map((attempt) => [attempt.testId.toString(), attempt]));

  const items = tests.map((test) => {
    const attempt = attemptByTest.get(test._id.toString());
    return {
      id: test._id.toString(),
      testName: test.testName,
      originalFileName: test.originalFileName,
      documentType: test.documentType,
      questionCount: test.questionCount,
      selectedQuestionTypes: test.selectedQuestionTypes,
      createdAt: test.createdAt,
      totalMarks: test.questionCount * test.marksPerQuestion,
      attempt: attempt ? {
        id: attempt._id.toString(),
        obtainedMarks: attempt.obtainedMarks,
        totalMarks: attempt.totalMarks,
        percentage: attempt.percentage,
        grade: attempt.grade,
        submittedAt: attempt.submittedAt,
      } : null,
    };
  });

  return success(res, 200, undefined, {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

async function getTest(req, res) {
  const test = await Test.findOne({ _id: req.params.testId, userId: req.user.id }).lean();
  if (!test) throw ApiError.notFound('Test not found.');
  return success(res, 200, undefined, { test: Test.toClientPayload(test) });
}

async function deleteTest(req, res) {
  const test = await Test.findOne({ _id: req.params.testId, userId: req.user.id });
  if (!test) throw ApiError.notFound('Test not found.');
  await Promise.all([test.deleteOne(), Attempt.deleteMany({ testId: test._id, userId: req.user.id })]);
  return success(res, 200, 'Test and its result were deleted.');
}

module.exports = { generate, listTests, getTest, deleteTest };
