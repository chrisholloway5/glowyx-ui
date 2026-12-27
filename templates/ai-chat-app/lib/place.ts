/** The place that the address names behind its hash. One that was cut off in the middle of a letter names none. */
export function placeInAddress(): string {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return "";
  }
}
