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

_In progress._
