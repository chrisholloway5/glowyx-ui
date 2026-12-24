// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 113,
  /** Each of them in each combination of its variants. */
  looks: 3880,
  /** Icons, and the same in each of their styles. */
  drawings: 1245,
  drawnIcons: 6225,
  /** CSS variables that an app may set. */
  variables: 97,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 20,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 0, mode: 0, style: 0 },
  kinds: {
    component: 81,
    chart: 4,
    effect: 17,
    icon: 11,
    hook: 59,
    block: 1,
    theme: 1,
    font: 150,
    lib: 115,
  },
  categories: {
    forms: 25,
    dates: 0,
    "data-display": 8,
    media: 2,
    navigation: 11,
    layout: 8,
    overlays: 11,
    feedback: 10,
    charts: 4,
    "text-effects": 6,
    "background-effects": 5,
    "interactive-effects": 6,
    icons: 11,
    ai: 0,
    commerce: 0,
    "website-templates": 0,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 1,
    typography: 156,
    hooks: 59,
  },
} as const;
