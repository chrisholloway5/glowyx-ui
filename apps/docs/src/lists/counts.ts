// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 565,
  /** Each of them in each combination of its variants. */
  looks: 27019,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 1245,
  /** CSS variables that an app may set. */
  variables: 650,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 20,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 417,
    chart: 68,
    effect: 47,
    icon: 33,
    hook: 104,
    block: 18,
    template: 0,
    theme: 17,
    font: 150,
    lib: 421,
  },
  categories: {
    forms: 82,
    dates: 37,
    "data-display": 48,
    media: 28,
    navigation: 37,
    layout: 19,
    overlays: 23,
    feedback: 42,
    charts: 68,
    "text-effects": 12,
    "background-effects": 8,
    "interactive-effects": 27,
    icons: 33,
    ai: 37,
    commerce: 48,
    templates: 0,
    "website-templates": 17,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 166,
    hooks: 104,
  },
} as const;
