'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const request = require('supertest');
const JSZip = require('jszip');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { SMTPServer } = require('smtp-server');

const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
  const address = server.server?.address?.() || server.address?.();
  resolve(address.port);
}));

async function createDocx() {
  const paragraphs = Array.from({ length: 12 }, (_, index) =>
    `Photosynthesis converts sunlight into chemical energy in green plants in step ${index + 1}. Chlorophyll absorbs light and water is split to release oxygen.`);
  const zip = new JSZip();
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.map((text) => `<w:p><w:r><w:t>${text}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}

function tokenFromEmail(raw, pattern) {
  const decoded = String(raw || '')
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-F]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  const match = pattern.exec(decoded);
  return match ? match[1] : null;
}

test('full student workflow: register → verify → generate → attempt → result', { timeout: 180000 }, async () => {
  process.env.MONGOMS_STARTUP_TIMEOUT = '60000';
  const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });

  const emails = [];
  const smtp = new SMTPServer({
    authOptional: true,
    disabledCommands: ['STARTTLS'],
    onAuth(auth, _session, callback) {
      if (auth.username === 'test' && auth.password === 'test') callback(null, { user: 'test' });
      else callback(new Error('Invalid credentials'));
    },
    onData(stream, _session, callback) {
      let raw = '';
      stream.on('data', (chunk) => { raw += chunk.toString(); });
      stream.on('end', () => { emails.push(raw); callback(null, '250 Message accepted'); });
    },
  });
  const smtpPort = await listen(smtp);

  let aiCall = 0;
  const ai = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const payload = JSON.parse(body);
      const prompt = payload.messages?.find((message) => message.role === 'user')?.content || '';
      const countMatch = /Create (\d+) questions/i.exec(prompt);
      const count = countMatch ? Number(countMatch[1]) : 5;
      const system = payload.messages?.find((message) => message.role === 'system')?.content || '';
      const selected = ['SCQ', 'MCQ', 'NAT'].filter((type) => system.includes(`- ${type}:`));
      const questions = Array.from({ length: Math.min(count, 12) }, (_, index) => {
        const type = selected[index % Math.max(selected.length, 1)] || 'SCQ';
        aiCall += 1;
        if (type === 'NAT') {
          return { questionType: 'NAT', question: `What value does photosynthesis variable ${aiCall} produce in this chapter?`, expectedAnswer: aiCall, tolerance: 0.01, explanation: 'The document states this numerical value explicitly.' };
        }
        return {
          questionType: type,
          question: `According to the notes, which statement about photosynthesis is correct for item ${aiCall}?`,
          options: [
            { id: 'A', text: `Incorrect option alpha ${aiCall}` },
            { id: 'B', text: `Chlorophyll absorbs light energy during photosynthesis ${aiCall}` },
            { id: 'C', text: `Incorrect option gamma ${aiCall}` },
            { id: 'D', text: `Another correct note from photosynthesis ${aiCall}` },
          ],
          correctAnswers: type === 'MCQ' ? ['B', 'D'] : ['B'],
          explanation: 'Chlorophyll absorbs the light energy used by the plant.',
        };
      });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ questions }) } }] }));
    });
  });
  const aiPort = await listen(ai);

  process.env.NODE_ENV = 'test';
  process.env.PORT = '5000';
  process.env.MONGODB_URI = mongo.getUri('noteiq_test');
  process.env.MONGODB_DB_NAME = 'noteiq_test';
  process.env.JWT_ACCESS_SECRET = '0f9a1c2e4b6d8f0a1c3e5b7d9f1a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a';
  process.env.JWT_REFRESH_SECRET = '1e3b5d7f9a2c4e6b8d0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b';
  process.env.ACCESS_TOKEN_TTL = '15m';
  process.env.REFRESH_TOKEN_TTL = '7d';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.SERVER_URL = 'http://localhost:5000';
  process.env.TRUST_PROXY = '0';
  process.env.EMAIL_PROVIDER = 'smtp';
  process.env.BREVO_API_KEY = '';
  process.env.SMTP_HOST = '127.0.0.1';
  process.env.SMTP_PORT = String(smtpPort);
  process.env.SMTP_SECURE = 'false';
  process.env.SMTP_REQUIRE_TLS = 'false';
  process.env.SMTP_USER = 'test';
  process.env.SMTP_PASS = 'test';
  process.env.SMTP_FROM = 'NoteIQ <test@noteiq.test>';
  process.env.AI_PROVIDER = 'openai-compatible';
  process.env.AI_BASE_URL = `http://127.0.0.1:${aiPort}/v1`;
  process.env.AI_API_KEY = 'test-key';
  process.env.AI_MODEL = 'test-model';
  process.env.AI_TIMEOUT_MS = '30000';
  process.env.AI_MAX_RETRIES = '1';
  process.env.MAX_FILE_SIZE = String(5 * 1024 * 1024);
  process.env.UPLOAD_DIR = './uploads/tmp';

  for (const key of Object.keys(require.cache)) {
    if (key.includes(`${pathSep()}server${pathSep()}config${pathSep()}env.js`) || key.includes(`${pathSep()}server${pathSep()}app.js`) || key.includes(`${pathSep()}server${pathSep()}controllers`) || key.includes(`${pathSep()}server${pathSep()}services`) || key.includes(`${pathSep()}server${pathSep()}routes`) || key.includes(`${pathSep()}server${pathSep()}middleware`)) {
      delete require.cache[key];
    }
  }

  const app = require('../app');
  const fsSync = require('node:fs');
  const uploadDir = require('../config/env').uploadDir;

  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'noteiq_test' });

    const agent = request.agent(app);
    const other = request.agent(app);

    const register = await agent.post('/api/auth/register').send({
      name: 'Test Student', email: 'student@noteiq.test', password: 'StrongPass1!', currentClass: 'Class 12 Biology',
    });
    assert.equal(register.status, 201, JSON.stringify(register.body));
    assert.ok(!JSON.stringify(register.body).includes('password'));

    const verifiedToken = tokenFromEmail(emails[0], /token=([a-f0-9]{64})/i);
    assert.ok(verifiedToken, 'verification token should be present in the email');

    const blocked = await agent.get('/api/users/profile');
    assert.equal(blocked.status, 401);

    const unverifiedLogin = await agent.post('/api/auth/login').send({ email: 'student@noteiq.test', password: 'StrongPass1!' });
    assert.equal(unverifiedLogin.status, 403);
    assert.equal(unverifiedLogin.body.details.verificationRequired, true);

    const verify = await agent.get('/api/auth/verify-email').query({ token: verifiedToken });
    assert.equal(verify.status, 200);
    const reuse = await agent.get('/api/auth/verify-email').query({ token: verifiedToken });
    assert.equal(reuse.status, 400, 'verification tokens must be single-use');

    const login = await agent.post('/api/auth/login').send({ email: 'student@noteiq.test', password: 'StrongPass1!' });
    assert.equal(login.status, 200);
    assert.match(login.headers['set-cookie'][0], /HttpOnly/i);

    const profile = await agent.get('/api/users/profile');
    assert.equal(profile.status, 200);
    assert.equal(profile.body.data.user.email, 'student@noteiq.test');

    const file = await createDocx();
    const generated = await agent.post('/api/tests/generate')
      .field('testName', 'Photosynthesis revision')
      .field('questionCount', '5')
      .field('questionTypes', 'SCQ')
      .field('questionTypes', 'MCQ')
      .field('questionTypes', 'NAT')
      .field('idempotencyKey', 'integration-test-key-123')
      .attach('document', file, 'notes.docx');
    assert.equal(generated.status, 201, JSON.stringify(generated.body));
    const testId = generated.body.data.test.id;
    assert.equal(generated.body.data.test.questions.length, 5);
    assert.ok(!JSON.stringify(generated.body).includes('correctAnswers'), 'answer keys must not leak before submission');
    assert.ok(aiCall > 0, 'the AI endpoint should have been called');

    const filesBeforeDuplicate = fsSync.readdirSync(uploadDir).length;
    const duplicate = await agent.post('/api/tests/generate')
      .field('testName', 'Photosynthesis revision')
      .field('questionCount', '5')
      .field('questionTypes', 'SCQ')
      .field('idempotencyKey', 'integration-test-key-123')
      .attach('document', file, 'notes.docx');
    assert.equal(duplicate.status, 200, 'idempotent generation should reuse the test');
    assert.equal(duplicate.body.data.test.id, testId);
    assert.equal(fsSync.readdirSync(uploadDir).length, filesBeforeDuplicate, 'idempotent generation must not leave temporary documents behind');

    const fetched = await agent.get(`/api/tests/${testId}`);
    assert.equal(fetched.status, 200);
    assert.ok(!JSON.stringify(fetched.body).includes('explanation'));

    const unsupported = await agent.post('/api/tests/generate')
      .field('testName', 'Invalid file')
      .field('questionCount', '5')
      .field('questionTypes', 'SCQ')
      .field('idempotencyKey', 'integration-test-key-999')
      .attach('document', Buffer.from('not a document'), 'notes.exe');
    assert.equal(unsupported.status, 400);

    const filesBeforeInvalidRequest = fsSync.readdirSync(uploadDir).length;
    const invalidFields = await agent.post('/api/tests/generate')
      .field('testName', 'Invalid fields')
      .field('questionCount', '7')
      .field('questionTypes', 'SCQ')
      .field('idempotencyKey', 'integration-test-key-bad')
      .attach('document', file, 'notes.docx');
    assert.equal(invalidFields.status, 400);
    assert.equal(fsSync.readdirSync(uploadDir).length, filesBeforeInvalidRequest, 'failed uploads must not leave temporary documents behind');

    const submit = await agent.post(`/api/attempts/${testId}/submit`).send({
      answers: Array.from({ length: 5 }, (_, index) => ({ index, answer: index === 0 ? 'B' : null })),
    });
    assert.equal(submit.status, 201, JSON.stringify(submit.body));
    const result = submit.body.data.result;
    assert.equal(result.totalQuestions, 5);
    assert.equal(result.grade.length > 0, true);
    assert.ok(result.answers.every((item) => item.explanation && item.correctAnswer !== undefined));

    const doubleSubmit = await agent.post(`/api/attempts/${testId}/submit`).send({ answers: [] });
    assert.equal(doubleSubmit.status, 200, 'duplicate submission should return the existing result');
    assert.equal(doubleSubmit.body.data.result.id, result.id);

    const savedResult = await agent.get(`/api/attempts/${result.id}`);
    assert.equal(savedResult.status, 200);
    assert.equal(savedResult.body.data.result.obtainedMarks, result.obtainedMarks);

    const otherTest = await other.get(`/api/tests/${testId}`);
    assert.equal(otherTest.status, 401);

    const register2 = await other.post('/api/auth/register').send({
      name: 'Second Student', email: 'other@noteiq.test', password: 'StrongPass1!', currentClass: 'Class 11',
    });
    assert.equal(register2.status, 201);
    const otherToken = tokenFromEmail(emails[1], /token=([a-f0-9]{64})/i);
    await other.get('/api/auth/verify-email').query({ token: otherToken });
    await other.post('/api/auth/login').send({ email: 'other@noteiq.test', password: 'StrongPass1!' });
    const crossUserTest = await other.get(`/api/tests/${testId}`);
    assert.equal(crossUserTest.status, 404, 'users must not access other students’ tests');
    const crossUserResult = await other.get(`/api/attempts/${result.id}`);
    assert.equal(crossUserResult.status, 404);

    const forgot = await request(app).post('/api/auth/forgot-password').send({ email: 'student@noteiq.test' });
    assert.equal(forgot.status, 200);
    const resetEmail = emails.find((email) => email.includes('Reset your NoteIQ password'));
    assert.ok(resetEmail, 'password reset email should be captured');
    const actualResetToken = tokenFromEmail(resetEmail, /token=([a-f0-9]{64})/i);
    const reset = await request(app).post('/api/auth/reset-password').send({ token: actualResetToken, password: 'NewStrongPass2!' });
    assert.equal(reset.status, 200, JSON.stringify(reset.body));
    const reusedReset = await request(app).post('/api/auth/reset-password').send({ token: actualResetToken, password: 'NewStrongPass2!' });
    assert.equal(reusedReset.status, 400);

    const oldPasswordLogin = await request(app).post('/api/auth/login').send({ email: 'student@noteiq.test', password: 'StrongPass1!' });
    assert.equal(oldPasswordLogin.status, 401);
    const newPasswordLogin = await request(app).post('/api/auth/login').send({ email: 'student@noteiq.test', password: 'NewStrongPass2!' });
    assert.equal(newPasswordLogin.status, 200);

    await agent.post('/api/auth/logout');
    const refreshAfterLogout = await agent.post('/api/auth/refresh');
    assert.equal(refreshAfterLogout.status, 401, 'refresh tokens must be invalidated on logout');
  } finally {
    await mongoose.disconnect().catch(() => {});
    await mongo.stop().catch(() => {});
    await new Promise((resolve) => smtp.close(resolve));
    await new Promise((resolve) => ai.close(resolve));
  }
});

function pathSep() { return require('node:path').sep; }
