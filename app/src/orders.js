import { config } from './config.js';
import { generateLoremIpsum } from './lorem.js';
import { adminGraphql } from './shopify.js';

const SET_METAFIELD = /* GraphQL */ `
  mutation SetOrderLoremIpsum($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      metafields {
        id
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

/**
 * Writes generated text to the order's custom.lorem_ipsum metafield.
 *
 * `compareDigest: null` tells Shopify to write only if the metafield doesn't exist yet. Shopify
 * delivers webhooks at least once, so the same order can arrive twice; the second delivery must not
 * replace the text that is already there.
 *
 * Returns 'created' or 'exists'.
 */
export async function addLoremIpsumToOrder(orderGid) {
  const { namespace, key, type } = config.metafield;

  const data = await adminGraphql(SET_METAFIELD, {
    metafields: [
      {
        ownerId: orderGid,
        namespace,
        key,
        type,
        value: generateLoremIpsum(),
        compareDigest: null,
      },
    ],
  });

  const { userErrors } = data.metafieldsSet;
  if (userErrors.length === 0) return 'created';
  if (userErrors.every((error) => error.code === 'STALE_OBJECT')) return 'exists';

  throw new Error(`metafieldsSet failed: ${JSON.stringify(userErrors)}`);
}
