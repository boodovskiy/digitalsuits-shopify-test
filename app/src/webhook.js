import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Shopify signs every webhook with the app's client secret: X-Shopify-Hmac-Sha256 is the base64
 * HMAC-SHA256 of the raw request body. It has to be computed from the exact bytes received,
 * because parsing and re-serialising the JSON would change them.
 */
export function isValidWebhookSignature(rawBody, hmacHeader, secret) {
  if (!hmacHeader) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const received = Buffer.from(hmacHeader, 'base64');

  // timingSafeEqual throws on different lengths, and a constant-time comparison does not reveal
  // how many leading bytes of a forged signature were correct.
  return received.length === expected.length && timingSafeEqual(received, expected);
}
