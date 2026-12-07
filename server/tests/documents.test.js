'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const JSZip = require('jszip');
const { PDFDocument, StandardFonts } = require('pdf-lib');
const { validateDocument } = require('../services/document/validate');
const { extractText } = require('../services/document/extract');

const tempDir = fsSync.mkdtempSync(path.join(os.tmpdir(), 'noteiq-docs-'));
const write = async (name, buffer) => {
  const filePath = path.join(tempDir, name);
  await fs.writeFile(filePath, buffer);
  return filePath;
};

const sentence = 'Photosynthesis converts sunlight into chemical energy inside plant cells during several steps.';

test('extracts text from a PDF with paragraph boundaries', async () => {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText(sentence, { x: 40, y: 700, size: 11, font });
  page.drawText('Chlorophyll absorbs light energy.', { x: 40, y: 670, size: 11, font });
  const filePath = await write('sample.pdf', Buffer.from(await pdf.save()));
  await validateDocument(filePath, '.pdf');
  const text = await extractText(filePath, '.pdf');
  assert.match(text, /Photosynthesis/i);
  assert.match(text, /Chlorophyll/i);
});

test('extracts paragraphs from DOCX in order', async () => {
  const zip = new JSZip();
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${Array.from({ length: 8 }, () => `<w:p><w:r><w:t>${sentence}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`);
  const filePath = await write('sample.docx', await zip.generateAsync({ type: 'nodebuffer' }));
  await validateDocument(filePath, '.docx');
  const text = await extractText(filePath, '.docx');
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  assert.equal(lines.length, 8);
  assert.match(text, /Photosynthesis/i);
});

test('extracts slide text from PPTX in slide order', async () => {
  const zip = new JSZip();
  zip.file('ppt/presentation.xml', '<p:presentation />');
  [1, 2, 3].forEach((number) => {
    zip.file(`ppt/slides/slide${number}.xml`, `<p:sld><a:p xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:r><a:t>Slide ${number} ${sentence}</a:t></a:r></a:p></p:sld>`);
  });
  const filePath = await write('sample.pptx', await zip.generateAsync({ type: 'nodebuffer' }));
  await validateDocument(filePath, '.pptx');
  const text = await extractText(filePath, '.pptx');
  assert.ok(text.indexOf('Slide 1') < text.indexOf('Slide 2'));
  assert.ok(text.indexOf('Slide 2') < text.indexOf('Slide 3'));
});

test('rejects mismatched signatures and malformed Office files', async () => {
  const fakePdf = await write('fake.pdf', Buffer.from('This is not a PDF'));
  await assert.rejects(() => validateDocument(fakePdf, '.pdf'), /not a valid PDF/i);

  const zip = new JSZip();
  zip.file('notes.txt', 'nothing useful here');
  const fakeDocx = await write('fake.docx', await zip.generateAsync({ type: 'nodebuffer' }));
  await assert.rejects(() => validateDocument(fakeDocx, '.docx'), /not a valid DOCX/i);

  const fakeDoc = await write('fake.doc', Buffer.from(sentence.repeat(10)));
  await assert.rejects(() => validateDocument(fakeDoc, '.doc'), /legacy Word/i);

  const fakePpt = await write('fake.ppt', Buffer.from(sentence.repeat(10)));
  await assert.rejects(() => validateDocument(fakePpt, '.ppt'), /legacy PowerPoint/i);
});

test('cleanup removes temporary fixtures', async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});
