'use strict';

const User = require('../models/User');
const Test = require('../models/Test');
const Attempt = require('../models/Attempt');
const { success } = require('../utils/apiResponse');

async function getProfile(req, res) {
  return success(res, 200, undefined, { user: req.user });
}

async function updateProfile(req, res) {
  const updates = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.currentClass !== undefined) updates.currentClass = req.body.currentClass;
  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
  return success(res, 200, 'Profile updated.', { user: user.toPublic() });
}

async function dashboard(req, res) {
  const userId = req.user.id;
  const [totalTestsCreated, totalTestsAttempted, aggregates, recentTests, recentAttempts] = await Promise.all([
    Test.countDocuments({ userId }),
    Attempt.countDocuments({ userId }),
    Attempt.aggregate([
      { $match: { userId: new (require('mongoose').Types.ObjectId)(userId) } },
      { $group: { _id: null, avg: { $avg: '$percentage' }, best: { $max: '$percentage' } } },
    ]),
    Test.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
    Attempt.find({ userId }).sort({ submittedAt: -1 }).limit(5).lean(),
  ]);

  const attemptByTest = new Map(recentAttempts.map((a) => [a.testId.toString(), a]));
  const recent = recentTests.map((test) => {
    const attempt = attemptByTest.get(test._id.toString());
    return {
      id: test._id.toString(),
      testName: test.testName,
      questionCount: test.questionCount,
      selectedQuestionTypes: test.selectedQuestionTypes,
      createdAt: test.createdAt,
      attempt: attempt ? { id: attempt._id.toString(), percentage: attempt.percentage, grade: attempt.grade, submittedAt: attempt.submittedAt } : null,
    };
  });

  return success(res, 200, undefined, {
    stats: {
      totalTestsCreated,
      totalTestsAttempted,
      averageScore: Number((aggregates[0]?.avg || 0).toFixed(2)),
      bestScore: Number((aggregates[0]?.best || 0).toFixed(2)),
    },
    recentTests: recent,
  });
}

module.exports = { getProfile, updateProfile, dashboard };
