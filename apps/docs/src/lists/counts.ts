// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 512,
  /** Each of them in each combination of its variants. */
  looks: 25244,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 1245,
  /** CSS variables that an app may set. */
  variables: 642,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 20,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 372,
    chart: 68,
    effect: 44,
    icon: 28,
    hook: 104,
    block: 1,
    theme: 17,
    font: 150,
    lib: 390,
  },
  categories: {
    forms: 76,
    dates: 32,
    "data-display": 42,
    media: 27,
    navigation: 34,
    layout: 19,
    overlays: 22,
    feedback: 39,
    charts: 68,
    "text-effects": 11,
    "background-effects": 7,
    "interactive-effects": 26,
    icons: 28,
    ai: 26,
    commerce: 39,
    "website-templates": 0,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 166,
    hooks: 104,
  },
} as const;
