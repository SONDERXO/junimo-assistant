import assert from 'node:assert/strict';
import test from 'node:test';
import { POST } from '../app/api/feedback/route.ts';

const sent = [];
let reply = () => new Response('{"id":"1"}');
globalThis.fetch = async (url, options) => {
  sent.push({ url, headers: options.headers, email: JSON.parse(options.body) });
  return reply();
};
const send = body => POST(new Request('http://localhost/api/feedback', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));

test('reports need server settings before anything is sent', async () => {
  delete process.env.RESEND_API_KEY;
  delete process.env.FEEDBACK_EMAIL;
  assert.equal((await send({ kind: 'bug', message: 'Broken' })).status, 503);
  assert.equal(sent.length, 0);
  process.env.RESEND_API_KEY = 'key';
  process.env.FEEDBACK_EMAIL = 'owner@example.com';
});

test('invalid reports are rejected', async () => {
  for (const body of ['{', 'null', { kind: 'spam', message: 'Hi' }, { kind: 'bug' }, { kind: 'bug', message: '  ' }, { kind: 'bug', message: 'a'.repeat(2001) }]) {
    assert.equal((await send(body)).status, 400, JSON.stringify(body).slice(0, 40));
  }
  assert.equal(sent.length, 0);
});

test('a report is emailed only to the owner as plain text', async () => {
  const response = await send({ kind: 'feature', message: ' <b>Add</b> a museum list ', to: 'someone@example.com' });
  assert.equal(response.status, 200);
  const [{ url, headers, email }] = sent;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(headers.Authorization, 'Bearer key');
  assert.equal(email.to, 'owner@example.com');
  assert.equal(email.subject, 'Junimo Assistant: Feature suggestion');
  assert.match(email.text, /^<b>Add<\/b> a museum list\n\nApp version \d/);
  assert.equal(email.html, undefined);
});

test('a failed email is reported without exposing provider details', async () => {
  reply = () => new Response('{"message":"owner@example.com is not allowed"}', { status: 403 });
  const response = await send({ kind: 'bug', message: 'Broken' });
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /owner@/);
  reply = () => { throw new Error('offline'); };
  assert.equal((await send({ kind: 'bug', message: 'Broken' })).status, 502);
});

test('a burst of reports is limited', async () => {
  reply = () => new Response('{"id":"1"}');
  const before = sent.length;
  const statuses = [];
  for (let i = 0; i < 8; i++) statuses.push((await send({ kind: 'bug', message: 'Again' })).status);
  assert.equal(statuses.at(-1), 429);
  assert.ok(sent.length - before < 8);
});
