// @ts-check
// Campaign tags for our own Google Play links.
//
// Play Console reads utm_source / utm_campaign from store-listing links and
// reports them under "UTM source and campaign", so tagging each link with the
// page it sits on shows which guide brings installs. The tags travel inside
// one URL-encoded `referrer` value, which is the form Google's docs show.
//
// Only our own package is ever tagged. Links to other apps are left alone.

const OWN_LISTING = 'https://play.google.com/store/apps/details?id=com.pagesage.app';

/**
 * Add campaign tags to a ReadYuga Play link. Any other URL, or a link that
 * already carries tags, comes back unchanged.
 * @param {string} url
 * @param {{ medium: string, campaign: string }} tags
 */
export function tagPlayLink(url, { medium, campaign }) {
  if (url !== OWN_LISTING) return url;
  const referrer = new URLSearchParams({
    utm_source: 'techyugalabs',
    utm_medium: medium,
    utm_campaign: campaign,
  }).toString();
  return `${url}&referrer=${encodeURIComponent(referrer)}`;
}

/**
 * Rehype plugin: tags ReadYuga Play links inside guides with the guide's own
 * slug (its file name), so writers keep using the plain link.
 */
export function rehypePlayLinks() {
  /**
   * @param {any} tree
   * @param {any} file
   */
  return (tree, file) => {
    const match = String(file.path ?? '')
      .replace(/\\/g, '/')
      .match(/\/content\/guides\/(.+)\.mdx?$/);
    if (!match) return;
    const tags = { medium: 'guide', campaign: match[1] };

    /** @param {any} node */
    const walk = (node) => {
      // Markdown links: [ReadYuga](https://...)
      if (node.type === 'element' && node.tagName === 'a' && typeof node.properties?.href === 'string') {
        node.properties.href = tagPlayLink(node.properties.href, tags);
      }
      // Raw <a class="store-btn" href="..."> written as JSX in the MDX.
      if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && node.name === 'a') {
        for (const attr of node.attributes) {
          if (attr.type === 'mdxJsxAttribute' && attr.name === 'href' && typeof attr.value === 'string') {
            attr.value = tagPlayLink(attr.value, tags);
          }
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
