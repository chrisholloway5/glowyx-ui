// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 610,
  /** Each of them in each combination of its variants. */
  looks: 28739,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 1245,
  /** CSS variables that an app may set. */
  variables: 665,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 54,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 452,
    chart: 68,
    effect: 52,
    icon: 38,
    hook: 104,
    block: 28,
    template: 1,
    theme: 17,
    font: 586,
    lib: 442,
  },
  categories: {
    forms: 85,
    dates: 39,
    "data-display": 52,
    media: 31,
    navigation: 42,
    layout: 21,
    overlays: 24,
    feedback: 43,
    charts: 68,
    "text-effects": 14,
    "background-effects": 8,
    "interactive-effects": 30,
    icons: 38,
    ai: 42,
    commerce: 53,
    templates: 1,
    "website-templates": 27,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 606,
    hooks: 104,
  },
} as const;
