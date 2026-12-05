import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { ApiError, generateDescription } from './groq.mjs';
import { nextQuestion, topics, MAX_QUESTIONS } from './clarify.mjs';

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.json': 'application/json' };
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}

async function readReport(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) throw new ApiError(415, 'INVALID_REPORT');
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 65_536) throw new ApiError(413, 'INVALID_REPORT');
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ApiError(400, 'INVALID_REPORT'); }
  if (typeof data?.report !== 'string' || !data.report.trim() || data.report.length > 6000) throw new ApiError(400, 'INVALID_REPORT');
  const clarifications = data.clarifications ?? [];
  if (!Array.isArray(clarifications) || clarifications.length > MAX_QUESTIONS) throw new ApiError(400, 'INVALID_REPORT');
  const seen = new Set();
  for (const item of clarifications) {
    if (!item || !topics.includes(item.id) || seen.has(item.id) || typeof item.question !== 'string' || !item.question.trim() || item.question.length > 220 ||
        (item.answer !== null && (typeof item.answer !== 'string' || !item.answer.trim() || item.answer.length > 1000))) throw new ApiError(400, 'INVALID_REPORT');
    seen.add(item.id);
  }
  return { report: data.report, clarifications };
}

export function createApp({ apiKey, model, fetchImpl, timeoutMs, distDir = new URL('../dist/', import.meta.url) } = {}) {
  const root = resolve(typeof distDir === 'string' ? distDir : fileURLToPath(distDir));
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/description' || url.pathname === '/api/clarify') {
        if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); throw new ApiError(405, 'METHOD_NOT_ALLOWED'); }
        // Same-origin browser requests only; Vite's proxy preserves the original Host.
        if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw new ApiError(403, 'FORBIDDEN');
        const { report, clarifications } = await readReport(req);
        const options = { apiKey, model, fetchImpl, timeoutMs };
        if (url.pathname === '/api/clarify') return json(res, 200, await nextQuestion(report, clarifications, options));
        const description = await generateDescription(report, { ...options, clarifications });
        return json(res, 200, { description });
      }
      if (url.pathname.startsWith('/api/')) return json(res, 404, { code: 'NOT_FOUND' });
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { code: 'METHOD_NOT_ALLOWED' });
      const pathname = decodeURIComponent(url.pathname);
      if (pathname.includes('\\') || pathname.split('/').some(part => part.startsWith('.'))) return json(res, 404, { code: 'NOT_FOUND' });
      const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
      if (!file.startsWith(root + sep)) return json(res, 404, { code: 'NOT_FOUND' });
      try {
        const body = await readFile(file);
        res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
        res.end(req.method === 'HEAD' ? undefined : body);
      } catch { json(res, 404, { code: 'NOT_FOUND' }); }
    } catch (error) {
      // Never return upstream errors, headers, the API key or report content.
      json(res, error instanceof ApiError ? error.status : 500, { code: error instanceof ApiError ? error.code : 'UNAVAILABLE' });
    }
  });
}
