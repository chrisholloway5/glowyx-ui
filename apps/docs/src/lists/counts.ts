// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 638,
  /** Each of them in each combination of its variants. */
  looks: 29289,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 7085,
  /** CSS variables that an app may set. */
  variables: 951,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 54,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 475,
    chart: 68,
    effect: 57,
    icon: 38,
    hook: 105,
    block: 37,
    template: 3,
    theme: 17,
    font: 586,
    lib: 471,
  },
  categories: {
    forms: 86,
    dates: 44,
    "data-display": 56,
    media: 32,
    navigation: 44,
    layout: 21,
    overlays: 25,
    feedback: 44,
    charts: 68,
    "text-effects": 15,
    "background-effects": 8,
    "interactive-effects": 34,
    icons: 38,
    ai: 45,
    commerce: 55,
    templates: 3,
    "website-templates": 36,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 609,
    hooks: 105,
  },
} as const;
