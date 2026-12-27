// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 727,
  /** Each of them in each combination of its variants. */
  looks: 30372,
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
    component: 548,
    chart: 81,
    effect: 60,
    icon: 38,
    hook: 159,
    block: 156,
    template: 10,
    theme: 20,
    font: 586,
    lib: 623,
  },
  categories: {
    forms: 100,
    dates: 46,
    "data-display": 85,
    media: 36,
    navigation: 45,
    layout: 23,
    overlays: 30,
    feedback: 52,
    charts: 81,
    "text-effects": 16,
    "background-effects": 9,
    "interactive-effects": 35,
    icons: 38,
    ai: 45,
    commerce: 62,
    templates: 10,
    "website-templates": 86,
    "app-templates": 50,
    "shop-templates": 20,
    themes: 20,
    typography: 610,
    hooks: 159,
  },
} as const;
