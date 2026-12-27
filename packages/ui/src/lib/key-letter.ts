/**
 * The letter of a key. On a keyboard with other letters it is that of the same place: "ф" is where "a" is. A sign
 * stays itself: on a Dvorak keyboard ";" is where "z" is, and Ctrl+; takes nothing back.
 */
export const letterOf = ({ key, code }: { key: string; code: string }) =>
  /^[ -~]$/.test(key) ? key.toLowerCase() : code.replace("Key", "").toLowerCase();
