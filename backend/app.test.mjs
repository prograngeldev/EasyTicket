import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './app.mjs';

const report = 'Desde que cambiamos el Wi-Fi, la laptop de caja no encuentra la impresora';
const draft = { problem: 'La laptop de caja no detecta la impresora.', context: 'El problema se presenta desde el cambio de Wi-Fi.', impact: null };
const secret = 'test-only-secret';
const completion = (description = draft, finish_reason = 'stop') => Response.json({ choices: [{ finish_reason, message: { content: JSON.stringify(description) } }] });
async function app(t, options = {}) {
  const server = createApp({ apiKey: secret, ...options });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const url = `http://127.0.0.1:${server.address().port}`;
  const post = (body = { report }, headers = {}, path = '/api/description') => fetch(`${url}${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  });
  return { url, post, clarify: (body = { report }, headers = {}) => post(body, headers, '/api/clarify') };
}

test('HTTP → Groq: private key, model, original report and validated plain text', async t => {
  const { url, post } = await app(t, { fetchImpl: async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization, `Bearer ${secret}`);
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'openai/gpt-oss-120b');
    assert.equal(JSON.parse(body.messages.at(-1).content).report, report);
    assert.equal(body.response_format.json_schema.strict, true);
    return completion();
  } });
  const response = await post({ report }, { Origin: url });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { description: `Problema reportado:\n${draft.problem}\n\nContexto:\n${draft.context}` });
});

test('missing key is actionable without calling Groq', async t => {
  const { post } = await app(t, { apiKey: '', fetchImpl: () => assert.fail('No upstream call expected') });
  const response = await post();
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { code: 'NOT_CONFIGURED' });
});

test('short report omits unavailable context and impact instead of filling them', async t => {
  const { post } = await app(t, { fetchImpl: async () => completion({ problem: 'La computadora no enciende.', context: null, impact: null }) });
  assert.deepEqual(await (await post()).json(), { description: 'Problema reportado:\nLa computadora no enciende.' });
});

test('formats reported context and impact as separate paragraphs', async t => {
  const { post } = await app(t, { fetchImpl: async () => completion({ ...draft, impact: 'No se pueden imprimir los recibos.' }) });
  assert.deepEqual(await (await post()).json(), { description: `Problema reportado:\n${draft.problem}\n\nContexto:\n${draft.context}\n\nImpacto:\nNo se pueden imprimir los recibos.` });
});

for (const [status, expectedStatus, code] of [[401, 502, 'INVALID_API_KEY'], [403, 502, 'INVALID_API_KEY'], [429, 429, 'RATE_LIMITED'], [500, 502, 'UNAVAILABLE']]) {
  test(`upstream ${status} maps safely to ${code}`, async t => {
    const { post } = await app(t, { fetchImpl: async () => new Response(`upstream ${secret} ${report}`, { status }) });
    const response = await post();
    assert.equal(response.status, expectedStatus);
    assert.deepEqual(await response.json(), { code });
  });
}

for (const [name, fetchImpl, status, code] of [
  ['network', async () => { throw new Error(secret); }, 502, 'UNAVAILABLE'],
  ['timeout', (_url, options) => new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(options.signal.reason))), 504, 'TIMEOUT'],
  ['body timeout', async () => ({ ok: true, json: async () => { throw new DOMException('Request timed out', 'TimeoutError'); } }), 504, 'TIMEOUT'],
]) {
  test(`${name} failure does not expose internal details`, async t => {
    const { post } = await app(t, { fetchImpl, timeoutMs: 20 });
    const response = await post();
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { code });
  });
}

for (const [name, upstream] of [
  ['truncated', () => completion(draft, 'length')],
  ['empty', () => completion({ ...draft, problem: ' ' })],
  ['missing section', () => completion({ problem: 'La computadora no enciende.' })],
  ['invalid section', () => completion({ ...draft, context: 42 })],
  ['oversized section', () => completion({ ...draft, problem: 'a'.repeat(1601) })],
  ['legacy facts', () => completion({ facts: ['La computadora no enciende.'] })],
  ['invalid JSON', () => new Response('not-json')],
  ['refusal', () => Response.json({ choices: [{ finish_reason: 'stop', message: { refusal: 'refused' } }] })],
]) {
  test(`rejects ${name} output`, async t => {
    const { post } = await app(t, { fetchImpl: async () => upstream() });
    const response = await post();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { code: 'INVALID_RESPONSE' });
  });
}

test('validates input, size, method and origin before upstream calls', async t => {
  const { url, post } = await app(t, { fetchImpl: () => assert.fail('No upstream call expected') });
  for (const body of [null, {}, { report: 5 }, { report: ' \n ' }, { report: 'a'.repeat(6001) }]) {
    assert.equal((await post(body)).status, 400);
  }
  assert.equal((await post({ report: 'a'.repeat(80_000) })).status, 413);
  assert.equal((await post({ report }, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post({ report }, { Origin: 'https://unrelated.example' })).status, 403);
  assert.equal((await fetch(`${url}/api/description`)).status, 405);
  const broken = await fetch(`${url}/api/description`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(broken.status, 400);
});

test('retry succeeds after quota error without server restart', async t => {
  let calls = 0;
  const { post } = await app(t, { fetchImpl: async () => ++calls === 1 ? new Response('', { status: 429 }) : completion() });
  assert.equal((await post()).status, 429);
  assert.equal((await post()).status, 200);
  assert.equal(calls, 2);
});

test('production serves only dist and does not expose backend env', async t => {
  const distDir = await mkdtemp(join(tmpdir(), 'easyticket-'));
  t.after(() => rm(distDir, { recursive: true, force: true }));
  await writeFile(join(distDir, 'index.html'), '<h1>EasyTicket</h1>');
  const { url } = await app(t, { distDir });
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '<h1>EasyTicket</h1>');
  for (const path of ['/backend/.env', '/.env', '/backend/index.mjs', '/%2e%2e%2fbackend%2f.env', '/api/missing']) {
    const response = await fetch(url + path);
    assert.equal(response.status, 404);
    assert.doesNotMatch(await response.text(), /GROQ_API_KEY|test-only-secret/);
  }
});

const history = [{ id: 'since', question: '¿Desde cuándo ocurre?', answer: 'Desde esta mañana.' }];
const unknownContext = { problem: 'Una computadora no enciende.', since: null, impact: null, scope: null };
const questionResult = { understanding: unknownContext, question: { topic: 'symptom', prompt: '¿Qué ves o escuchas cuando intentas encenderla?' } };

test('clarification endpoint requests one question and carries previous answers', async t => {
  const { clarify } = await app(t, { fetchImpl: async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.response_format.json_schema.name, 'support_clarification');
    const input = JSON.parse(body.messages.at(-1).content);
    assert.deepEqual(input.clarifications, history);
    assert.ok(!input.remainingTopics.includes('since'));
    assert.ok(!body.response_format.json_schema.schema.properties.question.properties.topic.enum.includes('since'));
    return completion(questionResult);
  } });
  const response = await clarify({ report: 'Una computadora no enciende.', clarifications: history });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ready: false, question: { id: 'symptom', prompt: questionResult.question.prompt } });
});

test('detailed report can proceed immediately without questions', async t => {
  const { clarify } = await app(t, { fetchImpl: async () => completion({ understanding: { ...unknownContext, since: 'Desde esta mañana.' }, question: null }) });
  assert.deepEqual(await (await clarify()).json(), { ready: true, question: null });
});

test('known problem and useful context end review even if model proposes an unnecessary question', async t => {
  const { clarify } = await app(t, { fetchImpl: async () => completion({
    understanding: { ...unknownContext, impact: 'No puede registrar ventas.' },
    question: { topic: 'changes', prompt: '¿Cambió algo antes de empezar?' },
  }) });
  assert.deepEqual(await (await clarify()).json(), { ready: true, question: null });
});

test('invalid understanding is rejected instead of silently skipping questions', async t => {
  const { clarify } = await app(t, { fetchImpl: async () => completion({ understanding: { problem: 42 }, question: null }) });
  const response = await clarify();
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { code: 'INVALID_RESPONSE' });
});

test('omission is sent as null and its topic is unavailable for more questions', async t => {
  const skipped = [{ ...history[0], answer: null }];
  const { clarify } = await app(t, { fetchImpl: async (_url, options) => {
    const input = JSON.parse(JSON.parse(options.body).messages.at(-1).content);
    assert.deepEqual(input.clarifications, skipped);
    assert.ok(!input.remainingTopics.includes('since'));
    return completion({ understanding: { ...unknownContext, since: 'Desde esta mañana.' }, question: null });
  } });
  assert.equal((await clarify({ report, clarifications: skipped })).status, 200);
});

for (const result of [
  { question: { topic: 'since', prompt: '¿Cuándo comenzó el problema?' } },
  { question: { topic: 'technical', prompt: '¿Qué versión tienes?' } },
  { ready: true, topic: 'impact', question: '¿Qué no puedes hacer?' },
  { question: { topic: 'impact', prompt: '' } },
  { question: { topic: 'impact', prompt: 'a'.repeat(221) } },
]) {
  test(`rejects inconsistent or repeated clarification ${JSON.stringify(result)}`, async t => {
    const { clarify } = await app(t, { fetchImpl: async () => completion({ understanding: unknownContext, ...result }) });
    const response = await clarify({ report, clarifications: history });
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { code: 'INVALID_RESPONSE' });
  });
}

test('six answered or skipped topics finish without another provider request', async t => {
  const clarifications = ['subject', 'symptom', 'since', 'scope', 'impact', 'changes'].map(id => ({ id, question: '¿Puedes contarnos algo más?', answer: null }));
  const { clarify } = await app(t, { fetchImpl: () => assert.fail('No upstream call expected') });
  assert.deepEqual(await (await clarify({ report, clarifications })).json(), { ready: true, question: null });
});

test('description uses answers and excludes omitted questions from provider facts', async t => {
  const clarifications = [...history, { id: 'impact', question: '¿Qué tarea no puedes hacer?', answer: null }];
  const { post } = await app(t, { fetchImpl: async (_url, options) => {
    const input = JSON.parse(JSON.parse(options.body).messages.at(-1).content);
    assert.equal(input.report, report);
    assert.deepEqual(input.clarifications, history);
    return completion();
  } });
  assert.equal((await post({ report, clarifications })).status, 200);
});

test('both endpoints reject invalid, duplicate or excessive answers before Groq', async t => {
  const { post, clarify } = await app(t, { fetchImpl: () => assert.fail('No upstream call expected') });
  for (const clarifications of [
    {}, [...history, ...history], [{ ...history[0], id: 'unknown' }], [{ ...history[0], question: '' }],
    [{ ...history[0], answer: ' ' }], [{ ...history[0], answer: 123 }], [{ ...history[0], answer: 'a'.repeat(1001) }],
    Array(7).fill(history[0]),
  ]) {
    for (const send of [post, clarify]) assert.equal((await send({ report, clarifications })).status, 400);
  }
});

test('clarification quota error can be retried with the same context', async t => {
  let calls = 0;
  const { clarify } = await app(t, { fetchImpl: async () => ++calls === 1 ? new Response('', { status: 429 }) : completion(questionResult) });
  assert.equal((await clarify()).status, 429);
  assert.equal((await clarify()).status, 200);
});
