import { config } from './config.js';

const shopUrl = `https://${config.shop}`;

// Client credentials grant: the app and the store are in the same organization, so the app
// exchanges its own client ID and secret for an Admin API token. Tokens live 24 hours.
let cachedToken = null;
let tokenExpiresAt = 0;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt) return cachedToken;

  const response = await fetch(`${shopUrl}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });

  if (!response.ok) {
    throw new Error(`Access token request failed: ${response.status} ${await response.text()}`);
  }

  const { access_token: accessToken, expires_in: expiresIn } = await response.json();
  cachedToken = accessToken;
  // Refresh five minutes early so a token never expires in the middle of a request.
  tokenExpiresAt = Date.now() + (expiresIn - 300) * 1000;
  return cachedToken;
}

export async function adminGraphql(query, variables = {}) {
  const response = await fetch(`${shopUrl}/admin/api/${config.apiVersion}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': await getAccessToken(),
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Admin API request failed: ${response.status} ${await response.text()}`);
  }

  const { data, errors } = await response.json();
  if (errors?.length) {
    throw new Error(`Admin API errors: ${JSON.stringify(errors)}`);
  }
  return data;
}
