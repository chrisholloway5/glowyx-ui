import { describe, expect, it } from "vitest";
import { platformOf } from "./platform.js";

const WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const MACOS =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const LINUX =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const CHROMEBOOK =
  "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const WINDOWS_PHONE =
  "Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1; Microsoft; RM-1152) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/52.0.2743.116 Mobile Safari/537.36 Edge/15.15254";
const ROBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

describe("platformOf", () => {
  it("names each system of a real user agent of today", () => {
    expect(platformOf(WINDOWS)).toBe("windows");
    expect(platformOf(MACOS)).toBe("macos");
    expect(platformOf(LINUX)).toBe("linux");
    expect(platformOf(CHROMEBOOK)).toBe("chromeos");
    expect(platformOf(ANDROID)).toBe("android");
    expect(platformOf(IPHONE)).toBe("ios");
  });

  it("doesn't find a Chromebook in the middle of a word", () => {
    expect(platformOf("Microsoft Office/16.0 (Windows NT 10.0; Microsoft Outlook 16.0)")).toBe(
      "windows",
    );
  });

  it("takes a Windows Phone and a robot for unknown", () => {
    expect(platformOf(WINDOWS_PHONE)).toBe("unknown");
    expect(platformOf(ROBOT)).toBe("unknown");
  });
});
