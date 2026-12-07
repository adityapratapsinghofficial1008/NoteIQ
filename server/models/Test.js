'use strict';

const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
}, { _id: false });

const questionSchema = new mongoose.Schema({
  questionType: { type: String, enum: ['SCQ', 'MCQ', 'NAT'], required: true },
  question: { type: String, required: true, trim: true, maxlength: 2000 },
  options: { type: [optionSchema], default: undefined },
  correctAnswers: { type: [String], default: undefined },
  expectedAnswer: { type: Number, default: undefined },
  tolerance: { type: Number, default: 0.01 },
  unit: { type: String, default: '' },
  explanation: { type: String, required: true, trim: true, maxlength: 1500 },
}, { _id: false });

const testSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  testName: { type: String, required: true, trim: true, maxlength: 120 },
  originalFileName: { type: String, required: true, maxlength: 255 },
  documentType: { type: String, required: true },
  questionCount: { type: Number, required: true, min: 5, max: 30 },
  selectedQuestionTypes: { type: [String], required: true },
  marksPerQuestion: { type: Number, required: true, min: 0.1 },
  questions: { type: [questionSchema], required: true },
  idempotencyKey: { type: String, default: null },
  status: { type: String, enum: ['ready', 'failed'], default: 'ready' },
  extraction: {
    characters: { type: Number, default: 0 },
    chunksUsed: { type: Number, default: 0 },
  },
}, { timestamps: true, collection: 'tests' });

testSchema.index({ userId: 1, createdAt: -1 });
testSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

testSchema.statics.toClientPayload = function toClientPayload(test) {
  return {
    id: test._id.toString(),
    testName: test.testName,
    originalFileName: test.originalFileName,
    documentType: test.documentType,
    questionCount: test.questionCount,
    selectedQuestionTypes: test.selectedQuestionTypes,
    marksPerQuestion: test.marksPerQuestion,
    totalMarks: test.questionCount * test.marksPerQuestion,
    status: test.status,
    createdAt: test.createdAt,
    questions: test.questions.map((question, index) => {
      const base = {
        index,
        questionType: question.questionType,
        question: question.question,
      };
      if (question.questionType === 'NAT') {
        return { ...base, unit: question.unit || '', tolerance: question.tolerance };
      }
      return { ...base, options: question.options.map((option) => ({ id: option.id, text: option.text })) };
    }),
  };
};

module.exports = mongoose.model('Test', testSchema);
