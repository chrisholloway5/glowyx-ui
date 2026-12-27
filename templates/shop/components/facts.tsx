/** What search engines read of a page: https://schema.org. Everything in it is also on the page, or they don't take it. */
export function Facts({ sheets }: { sheets: readonly object[] }) {
  const text = JSON.stringify({ "@context": "https://schema.org", "@graph": sheets });
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: it is JSON, and "<" is written so that no name of an article can end the script
      dangerouslySetInnerHTML={{ __html: text.replace(/</g, "\\u003c") }}
    />
  );
}
