// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 483,
  /** Each of them in each combination of its variants. */
  looks: 23471,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 1245,
  /** CSS variables that an app may set. */
  variables: 640,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 20,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 353,
    chart: 68,
    effect: 42,
    icon: 20,
    hook: 103,
    block: 1,
    theme: 17,
    font: 150,
    lib: 383,
  },
  categories: {
    forms: 75,
    dates: 32,
    "data-display": 36,
    media: 26,
    navigation: 31,
    layout: 19,
    overlays: 22,
    feedback: 35,
    charts: 68,
    "text-effects": 9,
    "background-effects": 7,
    "interactive-effects": 26,
    icons: 20,
    ai: 25,
    commerce: 36,
    "website-templates": 0,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 166,
    hooks: 103,
  },
} as const;
