// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 690,
  /** Each of them in each combination of its variants. */
  looks: 30129,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 7085,
  /** CSS variables that an app may set. */
  variables: 1269,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 2447,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 54,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 4, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 521,
    chart: 71,
    effect: 60,
    icon: 38,
    hook: 127,
    block: 151,
    template: 9,
    theme: 20,
    font: 586,
    lib: 541,
  },
  categories: {
    forms: 94,
    dates: 46,
    "data-display": 72,
    media: 36,
    navigation: 45,
    layout: 23,
    overlays: 27,
    feedback: 47,
    charts: 71,
    "text-effects": 16,
    "background-effects": 9,
    "interactive-effects": 35,
    icons: 38,
    ai: 45,
    commerce: 62,
    templates: 9,
    "website-templates": 86,
    "app-templates": 45,
    "shop-templates": 20,
    themes: 20,
    typography: 610,
    hooks: 127,
  },
} as const;
