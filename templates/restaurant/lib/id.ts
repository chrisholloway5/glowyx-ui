/** Names one order or one booking. `crypto.randomUUID` isn't there on a page without https, as on a phone at home. */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
