/** Sections that left Getting started, by their id, and where each is now. Links from npm lead to the old ones for good. */
export const movedSections = {
  "dark-mode": "/docs/dark-mode/",
  "change-the-theme": "/docs/theming/",
  "wireframe-mode": "/docs/theming/#wireframe-mode",
  "reduced-motion": "/docs/motion/#reduced-motion",
  "pausing-motion": "/docs/motion/#one-button-for-a-page",
  "two-rules": "/docs/common-tasks/",
  "style-a-part": "/docs/common-tasks/#style-one-part",
  "scrolling-layouts": "/docs/common-tasks/#inside-a-layout-that-scrolls",
  "nextjs-with-webpack": "/docs/nextjs/#with-webpack",
  "tests-with-jest": "/docs/common-tasks/#tests-with-jest",
  "right-to-left": "/docs/right-to-left/",
  "content-security-policy": "/docs/content-security-policy/",
} as const satisfies Readonly<Record<string, string>>;
