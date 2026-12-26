/** What the checks of the finished site read out of a page. They look at our own pages and make nothing safe. */

const entities: Readonly<Record<string, string>> = {
  "&lt;": "<",
  "&gt;": ">",
  "&amp;": "&",
  "&quot;": '"',
  "&#x27;": "'",
};

/** Text as a page shows it. Each sign is read once: `&amp;lt;` stands for the letters "&lt;". */
export const decoded = (text: string): string =>
  text.replace(/&(?:lt|gt|amp|quot|#x27);/g, (entity) => entities[entity] ?? entity);

/** A script element, up to the end tag that a browser takes for one: `</script >` is one too. */
const script = /(<script\b[^>]*>)[\s\S]*?<\/script\b[^>]*>/gi;

/** A page with the tags of its scripts, which say what is loaded, but not with what is in them. */
export const withoutScripts = (html: string): string => html.replace(script, "$1");

/** What stands between the tags of a page. */
export const betweenTags = (html: string): string => html.split(/<[^>]*>/).join("");
