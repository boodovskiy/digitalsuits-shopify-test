# DigitalSuits — Shopify Developer Test Assignment

Candidate: **Oleksandr Budovskyi**

Store: `digitalsuits-test-oleksandr-budovskyi.myshopify.com`

## 1. Highlight window section

Built from scratch on top of a clean [Dawn 16.2.0](https://github.com/Shopify/dawn) (the base theme is a
separate commit, so the section's own changes are easy to review).

Files:

- `theme/sections/highlight-window.liquid` — markup and schema
- `theme/assets/section-highlight-window.css` — styles
- `theme/assets/highlight-window.js` — add-to-cart behaviour (`<highlight-cart-button>`)
- `theme/templates/index.json` — three demo instances on the home page

### What can be customized in the theme editor

**Section**

- Background image (respects the focal point), fallback background color, section height
- Content box position: left / center / right and top / center / bottom / full height
- Text alignment, outer spacing, "show content below the image on mobile"
- Content box: background color, width, inner spacing, spacing between elements
- Heading and text fonts (Shopify font library) and sizes
- Colors: heading, text, button/link, label on filled button

The fonts in the mockup (Kessler Display and GT America) are commercial and need a web license, so they
are not included. The defaults are Cormorant for headings and the system sans-serif for text; both can be
changed in the theme editor.

**Blocks** — image, heading, text and button can be added, removed and reordered:

- Image: picker + width
- Heading: text + HTML tag (h1/h2/h3/p)
- Text: rich text
- Button: label, style (underlined link / filled / outlined) and **on click**:
  - *Open a link* — regular `<a>` with optional new tab
  - *Add product to cart* — adds the first available variant of the selected product

### Add to cart

The button is a real `product` form, so it works without JavaScript too. With JS it posts to
`/cart/add.js` and then hands the response to Dawn's cart drawer or cart notification
(`renderContents`), publishes Dawn's `cart-update` event and shows errors inline (for example when the
product is out of stock). If the theme is set to the cart page mode, it redirects to `/cart`, the same
as Dawn's product form.

### Local development

```bash
cd theme
shopify theme dev --store digitalsuits-test-oleksandr-budovskyi.myshopify.com
shopify theme check
```

## 2. `orders/create` webhook

A small Node.js service (no npm dependencies) that writes generated Lorem Ipsum to the
`custom.lorem_ipsum` metafield of every new order. It runs at `https://ds-test.specialcase.net`.

### How it works

```
new order → orders/create webhook → HMAC check → metafieldsSet → 200 OK
```

1. Shopify sends `orders/create` to `/webhooks/orders-create`. The subscription is declared in
   `shopify.app.toml`.
2. The service checks `X-Shopify-Hmac-Sha256` against the raw request body. An invalid signature gets
   `401`; a signed webhook for another topic or store gets `200` and is ignored.
3. It generates two paragraphs of text and saves them to the order with `metafieldsSet`.
4. It answers `200` only after the text is saved. If something fails, it answers with an error.

### Key decisions

- **Client credentials grant.** The app and the store belong to the same Shopify organization, so the
  service gets its own Admin API token and doesn't need an OAuth flow or a token database. Tokens live
  for 24 hours; the service keeps the current one in memory and requests a new one five minutes before
  it expires.
- **Respond after the write.** Shopify retries a failed delivery up to 8 times over 4 hours, so a
  temporary error doesn't lose the order and no separate queue is needed at this scale. API calls
  time out after 4 seconds to stay within Shopify's 5-second limit.
- **No duplicates.** Shopify can deliver the same webhook more than once. `compareDigest: null` makes
  Shopify write the metafield only if it doesn't exist yet, so a repeated or parallel delivery can't
  replace the text. This needs no database and has no gap between a check and a write. The resulting
  `STALE_OBJECT` error is treated as "already done".
- **IP allowlist.** The app accepts Admin API requests only from the server's IPv4 and IPv6 addresses,
  so a leaked access token can't be used for API calls from anywhere else.
- **Protected customer data, level 1 only.** Orders are protected data, so the app needs level 1
  access. It doesn't request level 2 (name, address, email, phone). The code uses only the order ID
  and, for logs, the order number.

### Files

In `app/`:

- `shopify.app.toml` — app config: scopes and webhook subscription
- `src/server.js` — HTTP server and webhook handler
- `src/webhook.js` — signature check
- `src/orders.js` — writes the metafield
- `src/lorem.js` — text generator
- `src/shopify.js` — access token and Admin API client
- `src/config.js` — environment variables and metafield settings
- `scripts/create-metafield-definition.js` — one-time setup that creates the metafield definition and
  pins it on the order page
- `test/` — tests for the signature check and the text generator
- `deploy/` — nginx site and pm2 config

### Deployment

Requires Node.js 22.9+, nginx, certbot and pm2. The app has to be installed on the store, and the
server's IP addresses have to be in the app's IP allowlist.

1. Point the domain's DNS A record to the server.
2. Clone the repository and fill in the settings. The client secret is in Dev Dashboard → app →
   Settings.

   ```bash
   git clone https://github.com/boodovskiy/digitalsuits-shopify-test.git /var/www/ds-test
   cd /var/www/ds-test/app
   cp .env.example .env
   chmod 600 .env
   ```

3. Create the metafield definition. Run this on the server: the IP allowlist blocks Admin API requests
   from other machines.

   ```bash
   npm run setup:metafield
   ```

4. Start the service. `pm2 save` keeps it in the list that pm2 restores after a reboot (this needs
   `pm2 startup` to be set up once).

   ```bash
   pm2 start deploy/ecosystem.config.cjs
   pm2 save
   ```

5. Set up nginx and HTTPS:

   ```bash
   cp deploy/nginx.conf /etc/nginx/sites-available/ds-test
   ln -s /etc/nginx/sites-available/ds-test /etc/nginx/sites-enabled/ds-test
   nginx -t && systemctl reload nginx
   certbot --nginx -d ds-test.specialcase.net
   ```

6. Check that `https://ds-test.specialcase.net/health` returns `ok`, then release the app config with
   the webhook subscription. Run this on a machine with Shopify CLI:

   ```bash
   cd app
   shopify app deploy
   ```

### How to check

1. Create an order in the store.
2. Open it in the admin. The generated text is in the **Metafields** block, in the **Lorem ipsum** field.
   Reload the page if it isn't there yet.

Run the tests (no store or `.env` needed):

```bash
cd app
npm test
```
