const rightToLeft = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

/**
 * A sentence with the hosts in it set off, if it is in Hebrew, Arabic or another script that runs from right
 * to left. Without it, one that begins with a digit is turned round there: "163.com" reads "com.163".
 */
export function hostInText(text: string, hosts: readonly string[]): string {
  // Every other sentence stays as it is, to the letter.
  if (!rightToLeft.test(text)) return text;
  const parts = hosts
    .filter(Boolean)
    // One may be the beginning of the other.
    .sort((a, b) => b.length - a.length)
    .map((host) => host.replace(/[^\w-]/g, "\\$&"));
  return parts.length > 0 ? text.replace(new RegExp(parts.join("|"), "g"), "\u2066$&\u2069") : text;
}
