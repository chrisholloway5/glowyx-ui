/** A name that nothing else has. `crypto.randomUUID` isn't there on a page without https, as on a phone at home. */
export const newId = (kind: string) =>
  `${kind}-${Array.from(crypto.getRandomValues(new Uint8Array(9)), (byte) => byte.toString(36).padStart(2, "0")).join("")}`;
