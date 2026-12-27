/**
 * The words that an element shows, without the CSS that a component brings along: React 19 takes a
 * `<style>` to the head of the page, and React 18 leaves it where it was drawn.
 */
export function wordsOf(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const style of copy.querySelectorAll("style")) style.remove();
  return copy.textContent ?? "";
}
