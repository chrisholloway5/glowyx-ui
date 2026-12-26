// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 649,
  /** Each of them in each combination of its variants. */
  looks: 29537,
  /** Icons. Each counts once, however many styles it has. */
  drawings: 7085,
  /** CSS variables that an app may set. */
  variables: 1082,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 54,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 480,
    chart: 71,
    effect: 60,
    icon: 38,
    hook: 105,
    block: 49,
    template: 5,
    theme: 17,
    font: 586,
    lib: 479,
  },
  categories: {
    forms: 86,
    dates: 44,
    "data-display": 56,
    media: 34,
    navigation: 45,
    layout: 22,
    overlays: 25,
    feedback: 44,
    charts: 71,
    "text-effects": 16,
    "background-effects": 9,
    "interactive-effects": 35,
    icons: 38,
    ai: 45,
    commerce: 55,
    templates: 5,
    "website-templates": 48,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 610,
    hooks: 105,
  },
} as const;
