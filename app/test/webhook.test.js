import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';

import { isValidWebhookSignature } from '../src/webhook.js';

const secret = 'test-secret';
const body = Buffer.from('{"id":820982911946154500,"name":"#1001"}');
const sign = (payload, key = secret) => createHmac('sha256', key).update(payload).digest('base64');

test('accepts a body signed with the app secret', () => {
  assert.equal(isValidWebhookSignature(body, sign(body), secret), true);
});

test('rejects a body changed after signing', () => {
  const tampered = Buffer.from('{"id":820982911946154500,"name":"#1002"}');
  assert.equal(isValidWebhookSignature(tampered, sign(body), secret), false);
});

test('rejects a signature made with another secret', () => {
  assert.equal(isValidWebhookSignature(body, sign(body, 'other-secret'), secret), false);
});

test('rejects a missing or malformed signature header', () => {
  assert.equal(isValidWebhookSignature(body, undefined, secret), false);
  assert.equal(isValidWebhookSignature(body, '', secret), false);
  assert.equal(isValidWebhookSignature(body, 'not-a-signature', secret), false);
});
