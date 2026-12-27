/** The letter of a key. On a keyboard with other letters it is that of the same place: "ф" is where "a" is. */
export const letterOf = ({ key, code }: { key: string; code: string }) =>
  /^[a-z]$/i.test(key) ? key.toLowerCase() : code.replace("Key", "").toLowerCase();
