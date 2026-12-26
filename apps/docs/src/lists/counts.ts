// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 620,
  /** Each of them in each combination of its variants. */
  looks: 28955,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 7085,
  /** CSS variables that an app may set. */
  variables: 885,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 54,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 460,
    chart: 68,
    effect: 54,
    icon: 38,
    hook: 104,
    block: 31,
    template: 1,
    theme: 17,
    font: 586,
    lib: 450,
  },
  categories: {
    forms: 86,
    dates: 41,
    "data-display": 52,
    media: 32,
    navigation: 42,
    layout: 21,
    overlays: 24,
    feedback: 44,
    charts: 68,
    "text-effects": 14,
    "background-effects": 8,
    "interactive-effects": 32,
    icons: 38,
    ai: 42,
    commerce: 55,
    templates: 1,
    "website-templates": 30,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 607,
    hooks: 104,
  },
} as const;
