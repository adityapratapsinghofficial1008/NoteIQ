'use strict';

const fs = require('node:fs/promises');
const ApiError = require('../../utils/apiError');
const env = require('../../config/env');
const { cleanExtractedText } = require('../../utils/sanitize');

const MAX_TEXT = env.MAX_EXTRACTED_CHARS;

function limitText(value) {
  return cleanExtractedText(String(value || '').slice(0, MAX_TEXT));
}

async function extractPdf(filePath) {
  const { extractText } = require('unpdf');
  const data = new Uint8Array(await fs.readFile(filePath));
  const result = await extractText(data, { mergePages: false });
  const pages = Array.isArray(result.text) ? result.text : [result.text];
  if (pages.length > env.MAX_PDF_PAGES) {
    throw ApiError.badRequest(`The PDF has too many pages. Maximum is ${env.MAX_PDF_PAGES}.`);
  }
  const parts = [];
  let total = 0;
  for (const page of pages) {
    const text = limitText(page);
    if (!text) continue;
    parts.push(text);
    total += text.length;
    if (total >= MAX_TEXT) break;
  }
  return parts.join('\n\n').slice(0, MAX_TEXT);
}

async function extractDocx(filePath) {
  const mammoth = require('mammoth');
  const result = await mammoth.extractRawText({ path: filePath });
  return limitText(result.value);
}

async function extractDoc(filePath) {
  const WordExtractor = require('word-extractor');
  const extractor = new WordExtractor();
  const doc = await extractor.extract(filePath);
  return limitText(doc.getBody());
}

async function extractPptx(filePath) {
  const JSZip = require('jszip');
  const buffer = await fs.readFile(filePath);
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)/i)[1]);
      const nb = Number(b.match(/slide(\d+)/i)[1]);
      return na - nb;
    })
    .slice(0, env.MAX_PDF_PAGES);

  const slides = [];
  let total = 0;
  for (const name of slideNames) {
    const xml = String(await zip.files[name].async('string')).slice(0, MAX_TEXT * 2);
    const texts = [...xml.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)]
      .map((match) => cleanExtractedText(match[1]))
      .filter(Boolean);
    if (!texts.length) continue;
    const slide = texts.join(' ').slice(0, MAX_TEXT);
    slides.push(slide);
    total += slide.length;
    if (total >= MAX_TEXT) break;
  }
  return slides.join('\n\n').slice(0, MAX_TEXT);
}

async function extractPpt(filePath) {
  const pptToText = require('ppt-to-text');
  const text = await new Promise((resolve, reject) => {
    pptToText(filePath, (err, value) => (err ? reject(err) : resolve(value)));
  });
  return limitText(text);
}

async function extractText(filePath, extension) {
  try {
    switch (extension) {
      case '.pdf': return await extractPdf(filePath);
      case '.docx': return await extractDocx(filePath);
      case '.doc': return await extractDoc(filePath);
      case '.pptx': return await extractPptx(filePath);
      case '.ppt': return await extractPpt(filePath);
      default: throw ApiError.badRequest('Unsupported document type.');
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.badRequest('We could not read this document. It may be corrupted, encrypted, or use an unsupported format.');
  }
}

module.exports = { extractText };
