/**
 * The letters of a rich text without its editor and without a browser: for a server, and for the page
 * before its scripts have run.
 */

const entities: Record<string, string> = {
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  amp: "&",
};

/**
 * The text between the tags. Step by step, and no step goes over what was read before: a server does this
 * for each visitor, with a text that anybody may have sent.
 */
function betweenTags(html: string): string {
  let text = "";
  for (let at = 0; at < html.length; ) {
    const open = html.indexOf("<", at);
    text += html.slice(at, open < 0 ? undefined : open);
    if (open < 0) break;
    const tag = /^<(!--|[!?]|\/?[a-z][^\s/>]*)/i.exec(html.slice(open, open + 14))?.[1];
    if (!tag) {
      text += "<";
      at = open + 1;
      continue;
    }
    if (/^(?:\/(?:p|h[1-6]|li|blockquote|pre|div)|br)$/i.test(tag)) text += "\n";
    // What isn't shown goes up to its own end. What never ends goes to the end of the text, as in a browser.
    const end = /^(?:script|style)$/i.test(tag)
      ? /(?=<\/(?:script|style))/gi
      : tag === "!--"
        ? /--!?>/g
        : />/g;
    end.lastIndex = open + 1;
    const found = end.exec(html);
    at = found ? found.index + found[0].length : html.length;
  }
  return text;
}

/**
 * The letters of a text, without a browser: for the page before its scripts have run. It isn't made
 * safe by this, only shorter. Whoever shows it has to show it as text, as React does.
 */
export function plainText(value: string, format: "html" | "json"): string {
  if (format === "json") {
    const visit = (node: { text?: unknown; type?: unknown; children?: unknown }): string => {
      if (typeof node.text === "string") return node.text;
      if (node.type === "linebreak") return "\n";
      const children = Array.isArray(node.children) ? node.children : [];
      return children.map(visit).join(/^(root|list)$/.test(String(node.type)) ? "\n" : "");
    };
    try {
      return value && visit((JSON.parse(value) as { root: object }).root).trim();
    } catch {
      // The editor says so once it reads it.
      return "";
    }
  }
  return betweenTags(value)
    .replace(
      /&(?:#(\d+)|#[xX]([\da-fA-F]+)|(lt|gt|quot|apos|nbsp|amp));/g,
      (_, ten, sixteen, name) => {
        if (name) return entities[name] ?? "";
        const code = ten ? Number(ten) : Number.parseInt(sixteen, 16);
        // Half a sign is none, and a browser shows this instead.
        const whole = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
        return whole ? String.fromCodePoint(code) : "\ufffd";
      },
    )
    .trim();
}
