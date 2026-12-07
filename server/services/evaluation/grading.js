'use strict';

const env = require('../../config/env');

function gradeFor(percentage) {
  const match = env.gradingThresholds.find((entry) => percentage >= entry.minimum);
  return match ? match.grade : 'F';
}

module.exports = { gradeFor };
