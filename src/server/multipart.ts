import type { Request } from 'express';
import { DomainError } from '../db/repository.ts';

export interface ParsedMultipartFile {
  fieldName: string;
  filename: string;
  contentType: string;
  buffer: Buffer;
}

export interface ParsedMultipartPayload {
  fields: Record<string, string>;
  files: ParsedMultipartFile[];
}

/**
 * Pure, dependency-free, strictly bounded multipart/form-data parser.
 * Protects against oversized request bodies (413) and malformed boundaries (400).
 */
export function parseMultipartBuffer(
  body: Buffer,
  contentTypeHeader: string,
  maxParts = 16
): ParsedMultipartPayload {
  const boundaryMatch = contentTypeHeader.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  const boundary = boundaryMatch?.[1] ?? boundaryMatch?.[2];
  if (!boundary) {
    throw new DomainError(400, 'INVALID_MULTIPART', 'Missing multipart/form-data boundary.');
  }

  const delimiter = Buffer.from(`--${boundary}`);
  const crlf = Buffer.from('\r\n');
  const headerSep = Buffer.from('\r\n\r\n');

  const fields: Record<string, string> = {};
  const files: ParsedMultipartFile[] = [];

  let cursor = body.indexOf(delimiter);
  if (cursor === -1) {
    throw new DomainError(400, 'INVALID_MULTIPART', 'Malformed multipart body: boundary not found.');
  }

  let partCount = 0;
  while (cursor !== -1) {
    cursor += delimiter.length;
    // Closing delimiter `--`
    if (body[cursor] === 0x2d && body[cursor + 1] === 0x2d) {
      break;
    }
    // Skip CRLF after delimiter
    if (body[cursor] === 0x0d && body[cursor + 1] === 0x0a) {
      cursor += 2;
    }

    const nextDelimiter = body.indexOf(delimiter, cursor);
    if (nextDelimiter === -1) {
      break;
    }

    partCount += 1;
    if (partCount > maxParts) {
      throw new DomainError(400, 'TOO_MANY_PARTS', `Upload exceeds maximum of ${maxParts} parts.`);
    }

    const headerEnd = body.indexOf(headerSep, cursor);
    if (headerEnd === -1 || headerEnd > nextDelimiter) {
      throw new DomainError(400, 'INVALID_MULTIPART', 'Malformed multipart part headers.');
    }

    const rawHeaders = body.subarray(cursor, headerEnd).toString('utf8');
    let contentStart = headerEnd + headerSep.length;
    let contentEnd = nextDelimiter;
    // Trim trailing CRLF immediately preceding next boundary
    if (
      contentEnd >= contentStart + 2 &&
      body[contentEnd - 2] === crlf[0] &&
      body[contentEnd - 1] === crlf[1]
    ) {
      contentEnd -= 2;
    }

    const dispositionLine = rawHeaders
      .split('\r\n')
      .find((line) => line.toLowerCase().startsWith('content-disposition:'));
    if (!dispositionLine) {
      cursor = nextDelimiter;
      continue;
    }

    const nameMatch = dispositionLine.match(/name="([^"]+)"/i);
    const filenameMatch = dispositionLine.match(/filename="([^"]*)"/i);
    const fieldName = nameMatch?.[1];
    if (!fieldName) {
      cursor = nextDelimiter;
      continue;
    }

    const contentTypeLine = rawHeaders
      .split('\r\n')
      .find((line) => line.toLowerCase().startsWith('content-type:'));
    const partContentType = contentTypeLine
      ? contentTypeLine.slice('content-type:'.length).trim()
      : 'application/octet-stream';

    const partData = Buffer.from(body.subarray(contentStart, contentEnd));

    if (filenameMatch) {
      files.push({
        fieldName,
        filename: filenameMatch[1],
        contentType: partContentType,
        buffer: partData,
      });
    } else {
      fields[fieldName] = partData.toString('utf8');
    }

    cursor = nextDelimiter;
  }

  return { fields, files };
}

export async function readMultipartRequest(
  req: Request,
  options?: { maxTotalBytes?: number; maxParts?: number }
): Promise<ParsedMultipartPayload> {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    throw new DomainError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Photo uploads must use multipart/form-data.'
    );
  }

  const maxTotalBytes = options?.maxTotalBytes ?? 32 * 1024 * 1024;
  const contentLength = Number(req.headers['content-length'] ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxTotalBytes) {
    throw new DomainError(
      413,
      'PAYLOAD_TOO_LARGE',
      `Total upload size exceeds ${(maxTotalBytes / (1024 * 1024)).toFixed(0)} MB limit.`
    );
  }

  const chunks: Buffer[] = [];
  let total = 0;

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxTotalBytes) {
        settled = true;
        reject(
          new DomainError(
            413,
            'PAYLOAD_TOO_LARGE',
            `Total upload size exceeds ${(maxTotalBytes / (1024 * 1024)).toFixed(0)} MB limit.`
          )
        );
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    });
    req.on('error', (err) => {
      if (!settled) {
        settled = true;
        reject(new DomainError(400, 'UPLOAD_INTERRUPTED', 'Upload stream interrupted.', { cause: err }));
      }
    });
  });

  const combined = Buffer.concat(chunks, total);
  return parseMultipartBuffer(combined, contentType, options?.maxParts ?? 16);
}
