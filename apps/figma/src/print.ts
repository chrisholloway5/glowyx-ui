/** A short print of a text: the same for the same text, and as good as never the same for another. */
export function printFor(text: string): string {
  // FNV-1a, twice with different beginnings.
  let [a, b] = [0x811c9dc5, 0x01000193];
  for (let at = 0; at < text.length; at++) {
    const code = text.charCodeAt(at);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x5bd1e995);
  }
  return [a, b].map((half) => (half >>> 0).toString(36)).join("");
}
