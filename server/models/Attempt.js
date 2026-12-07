'use strict';

const mongoose = require('mongoose');

const submittedAnswerSchema = new mongoose.Schema({
  index: { type: Number, required: true },
  answer: { type: mongoose.Schema.Types.Mixed, default: null },
}, { _id: false });

const snapshotSchema = new mongoose.Schema({
  index: { type: Number, required: true },
  questionType: { type: String, required: true },
  question: { type: String, required: true },
  options: { type: [{ id: String, text: String }], default: undefined },
  submittedAnswer: { type: mongoose.Schema.Types.Mixed, default: null },
  correctAnswer: { type: mongoose.Schema.Types.Mixed, default: null },
  explanation: { type: String, default: '' },
  isCorrect: { type: Boolean, default: false },
  isUnanswered: { type: Boolean, default: false },
  obtainedMarks: { type: Number, default: 0 },
}, { _id: false });

const attemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  testId: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true, index: true },
  testName: { type: String, required: true },
  submittedAnswers: { type: [submittedAnswerSchema], default: [] },
  totalQuestions: { type: Number, required: true },
  correctAnswersCount: { type: Number, required: true },
  incorrectAnswersCount: { type: Number, required: true },
  unansweredCount: { type: Number, required: true },
  obtainedMarks: { type: Number, required: true },
  totalMarks: { type: Number, required: true },
  percentage: { type: Number, required: true },
  grade: { type: String, required: true },
  answers: { type: [snapshotSchema], required: true },
  submittedAt: { type: Date, default: Date.now },
}, { timestamps: true, collection: 'attempts' });

attemptSchema.index({ userId: 1, testId: 1 }, { unique: true });
attemptSchema.index({ userId: 1, submittedAt: -1 });

attemptSchema.statics.toClientPayload = function toClientPayload(attempt) {
  return {
    id: attempt._id.toString(),
    testId: attempt.testId.toString(),
    testName: attempt.testName,
    submittedAt: attempt.submittedAt,
    totalQuestions: attempt.totalQuestions,
    correctAnswersCount: attempt.correctAnswersCount,
    incorrectAnswersCount: attempt.incorrectAnswersCount,
    unansweredCount: attempt.unansweredCount,
    obtainedMarks: attempt.obtainedMarks,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    grade: attempt.grade,
    answers: attempt.answers.map((item) => ({
      index: item.index,
      questionType: item.questionType,
      question: item.question,
      options: item.options,
      submittedAnswer: item.submittedAnswer,
      correctAnswer: item.correctAnswer,
      explanation: item.explanation,
      isCorrect: item.isCorrect,
      isUnanswered: item.isUnanswered,
      obtainedMarks: item.obtainedMarks,
    })),
  };
};

module.exports = mongoose.model('Attempt', attemptSchema);
