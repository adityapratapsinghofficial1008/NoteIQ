'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const ApiError = require('../../utils/apiError');
const env = require('../../config/env');

const OLE_SIGNATURE = Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]);
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4B, 0x03, 0x04]);

function startsWith(buffer, signature) {
  return buffer.length >= signature.length && buffer.subarray(0, signature.length).equals(signature);
}

function containsMarker(buffer, marker) {
  return buffer.includes(Buffer.from(marker, 'ascii')) || buffer.includes(Buffer.from(marker, 'utf16le'));
}

function inspectArchive(zip) {
  const names = Object.keys(zip.files);
  if (names.length > env.MAX_ARCHIVE_ENTRIES) {
    throw ApiError.badRequest('The document contains too many internal files.');
  }
  let totalUncompressed = 0;
  for (const name of names) {
    const entry = zip.files[name];
    if (!entry || entry.dir) continue;
    const size = Number(entry._data?.uncompressedSize);
    if (!Number.isFinite(size) || size < 0) {
      throw ApiError.badRequest('The document contains invalid archive metadata.');
    }
    totalUncompressed += size;
    if (totalUncompressed > env.MAX_DECOMPRESSED_BYTES) {
      throw ApiError.badRequest('The document is too large once decompressed.');
    }
  }
}

async function validateDocument(filePath, extension) {
  const stats = await fs.stat(filePath);
  if (!stats.isFile() || stats.size === 0) {
    throw ApiError.badRequest('The uploaded document is empty or invalid.');
  }
  if (stats.size > env.MAX_FILE_SIZE) {
    throw ApiError.badRequest(`File is too large. Maximum size is ${Math.round(env.MAX_FILE_SIZE / 1024 / 1024)} MB.`);
  }
  const buffer = await fs.readFile(filePath);

  switch (extension) {
    case '.pdf': {
      if (!startsWith(buffer, Buffer.from('%PDF-'))) {
        throw ApiError.badRequest('The file is not a valid PDF document.');
      }
      if (!/%%EOF|startxref/i.test(buffer.subarray(Math.max(0, buffer.length - 4096)).toString('latin1'))) {
        throw ApiError.badRequest('The PDF document appears to be truncated or malformed.');
      }
      break;
    }
    case '.docx':
    case '.pptx': {
      if (!startsWith(buffer, ZIP_SIGNATURE)) {
        throw ApiError.badRequest(`The ${extension.slice(1).toUpperCase()} file is not a valid Office document.`);
      }
      const JSZip = require('jszip');
      let zip;
      try {
        // Do not force CRC/decompression here; inspect the central directory first.
        zip = await JSZip.loadAsync(buffer);
      } catch {
        throw ApiError.badRequest('The Office document is corrupted or encrypted.');
      }
      inspectArchive(zip);
      const required = extension === '.docx' ? /^word\/document\.xml$/i : /^ppt\/slides\/slide\d+\.xml$/i;
      const names = Object.keys(zip.files);
      if (!names.some((name) => required.test(name))) {
        throw ApiError.badRequest(`The uploaded file is not a valid ${extension.slice(1).toUpperCase()} document.`);
      }
      if (names.some((name) => name.includes('..') || name.startsWith('/') || /^[A-Za-z]:/.test(name))) {
        throw ApiError.badRequest('The document contains unsafe entries.');
      }
      break;
    }
    case '.doc': {
      if (!startsWith(buffer, OLE_SIGNATURE) || !containsMarker(buffer, 'WordDocument')) {
        throw ApiError.badRequest('The file is not a valid legacy Word (.doc) document.');
      }
      break;
    }
    case '.ppt': {
      if (!startsWith(buffer, OLE_SIGNATURE) || !containsMarker(buffer, 'PowerPoint Document')) {
        throw ApiError.badRequest('The file is not a valid legacy PowerPoint (.ppt) document.');
      }
      break;
    }
    default:
      throw ApiError.badRequest('Unsupported document type.');
  }

  return { size: stats.size, extension: path.extname(filePath).toLowerCase() };
}

module.exports = { validateDocument };
