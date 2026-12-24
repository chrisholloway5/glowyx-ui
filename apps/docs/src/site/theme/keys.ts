/** Where a visitor's theme and fonts are kept, and what wears them. Apart, so that the head script brings no React. */
export const THEME_KEY = "glowyx-custom-theme";
export const FONTS_KEY = "glowyx-custom-fonts";
/** The one <style> with both of them. Only site/theme/apply.ts and the head script write it. */
export const STYLE_ID = "glowyx-custom-theme";
