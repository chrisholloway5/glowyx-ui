/** `"unknown"`: a rarer system, such as FreeBSD, or a robot. */
export type Platform = "windows" | "macos" | "linux" | "chromeos" | "android" | "ios" | "unknown";

/**
 * Which system the text of a `User-Agent` header names, for a server. It can't tell an iPad, which says
 * that it is a Mac.
 */
export function platformOf(userAgent: string): Platform {
  // The order counts: a Windows Phone also says Android, and Android also says Linux.
  if (/windows phone/i.test(userAgent)) return "unknown";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  if (/android/i.test(userAgent)) return "android";
  // As a word: "Microsoft" has it in the middle.
  if (/\bcros\b/i.test(userAgent)) return "chromeos";
  if (/windows/i.test(userAgent)) return "windows";
  if (/macintosh|mac os/i.test(userAgent)) return "macos";
  if (/linux/i.test(userAgent)) return "linux";
  return "unknown";
}
