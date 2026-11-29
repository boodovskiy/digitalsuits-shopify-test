import { createServer } from 'node:http';

import { config } from './config.js';
import { addLoremIpsumToOrder } from './orders.js';
import { isValidWebhookSignature } from './webhook.js';

const WEBHOOK_PATH = '/webhooks/orders-create';
const MAX_BODY_BYTES = 5 * 1024 * 1024;

function log(message, details = {}) {
  console.log(JSON.stringify({ time: new Date().toISOString(), message, ...details }));
}

function send(res, status, body = '') {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(body);
}

async function readRawBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('Payload too large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handleOrderCreated(req, res) {
  const rawBody = await readRawBody(req);

  if (!isValidWebhookSignature(rawBody, req.headers['x-shopify-hmac-sha256'], config.clientSecret)) {
    log('Rejected webhook with an invalid signature');
    return send(res, 401, 'Invalid signature');
  }

  const webhookId = req.headers['x-shopify-webhook-id'];
  const topic = req.headers['x-shopify-topic'];
  const shop = req.headers['x-shopify-shop-domain'];

  // Signed by our app, but still make sure it is the event and the store this service is for.
  if (topic !== 'orders/create' || shop !== config.shop) {
    log('Ignored webhook', { webhookId, topic, shop });
    return send(res, 200);
  }

  const order = JSON.parse(rawBody);
  const result = await addLoremIpsumToOrder(order.admin_graphql_api_id);

  log(result === 'created' ? 'Lorem ipsum saved to order' : 'Order already has lorem ipsum', {
    webhookId,
    order: order.name,
    orderId: order.admin_graphql_api_id,
  });
  send(res, 200);
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');

  try {
    if (req.method === 'POST' && pathname === WEBHOOK_PATH) return await handleOrderCreated(req, res);
    if (req.method === 'GET' && pathname === '/health') return send(res, 200, 'ok');
    send(res, 404, 'Not found');
  } catch (error) {
    // A non-2xx answer makes Shopify retry the delivery later, so a temporary API failure doesn't
    // lose the order. The write is idempotent, so a retry can never produce a second text.
    log('Webhook processing failed', { error: error.message });
    if (!res.headersSent) send(res, error.status || 500, 'Error');
  }
});

server.listen(config.port, '127.0.0.1', () => {
  log(`Listening on 127.0.0.1:${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
