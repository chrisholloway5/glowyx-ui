/** A link that leads to another page in this tab, and where it leads. */
export interface FollowedLink {
  link: HTMLElement;
  url: URL;
}

/**
 * The link that an event happened on, if a press on it opens another page in this tab. Nothing for one that
 * opens a new tab, saves a file, goes to a place on this page or starts another program.
 */
export function followedLink(event: Event): FollowedLink | undefined {
  // The path, since from outside a link in a shadow root can't be seen.
  const link = event
    .composedPath()
    .find((node) => node instanceof Element && node.matches("a[href],area[href]")) as
    | HTMLElement
    | undefined;
  // In an editor a click only sets the cursor.
  if (!link || link.isContentEditable || link.hasAttribute("download")) return;
  if (!/^(_self|_top|_parent)?$/i.test(link.getAttribute("target") ?? "")) return;
  let url: URL;
  try {
    url = new URL(link.getAttribute("href") ?? "", link.baseURI);
  } catch {
    return;
  }
  if (!/^https?:$/.test(url.protocol)) return;
  // Not url.hash, which is empty for "#", the top of the page.
  if (url.href.includes("#") && url.href.split("#")[0] === location.href.split("#")[0]) return;
  return { link, url };
}

/** The link that a click follows in this tab. Nothing when somebody has taken the click, or holds a key for a new tab. */
export function linkClick(event: MouseEvent): FollowedLink | undefined {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  return followedLink(event);
}
