function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  shop: required('SHOPIFY_SHOP'),
  clientId: required('SHOPIFY_CLIENT_ID'),
  clientSecret: required('SHOPIFY_CLIENT_SECRET'),
  apiVersion: process.env.SHOPIFY_API_VERSION || '2026-10',
  port: Number(process.env.PORT || 3010),
  metafield: {
    namespace: 'custom',
    key: 'lorem_ipsum',
    type: 'multi_line_text_field',
  },
};
