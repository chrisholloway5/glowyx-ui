// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 584,
  /** Each of them in each combination of its variants. */
  looks: 27543,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 1245,
  /** CSS variables that an app may set. */
  variables: 660,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 20,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 433,
    chart: 68,
    effect: 50,
    icon: 33,
    hook: 104,
    block: 20,
    template: 1,
    theme: 17,
    font: 150,
    lib: 429,
  },
  categories: {
    forms: 83,
    dates: 39,
    "data-display": 48,
    media: 30,
    navigation: 39,
    layout: 20,
    overlays: 24,
    feedback: 43,
    charts: 68,
    "text-effects": 14,
    "background-effects": 8,
    "interactive-effects": 28,
    icons: 33,
    ai: 37,
    commerce: 50,
    templates: 1,
    "website-templates": 19,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 170,
    hooks: 104,
  },
} as const;
