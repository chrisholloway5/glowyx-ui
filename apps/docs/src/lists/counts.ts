// Written by `npm run sync` from the pieces' own files. Don't edit it.

/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: 416,
  /** Each of them in each combination of its variants. */
  looks: 20184,
  /** Icons, and the same in each of their styles. */
  drawings: 1245,
  drawnIcons: 6225,
  /** CSS variables that an app may set. */
  variables: 636,
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: 1925,
  /** Fonts that go together. `kinds.font` counts them too. */
  pairings: 40,
  /** By sort. What people call a theme is `theme`: colours for everything. */
  themes: { theme: 1, preset: 10, mode: 2, style: 4 },
  kinds: {
    component: 302,
    chart: 56,
    effect: 38,
    icon: 20,
    hook: 102,
    block: 1,
    theme: 17,
    font: 573,
    lib: 327,
  },
  categories: {
    forms: 66,
    dates: 21,
    "data-display": 33,
    media: 24,
    navigation: 28,
    layout: 17,
    overlays: 19,
    feedback: 29,
    charts: 56,
    "text-effects": 9,
    "background-effects": 6,
    "interactive-effects": 23,
    icons: 20,
    ai: 22,
    commerce: 32,
    "website-templates": 0,
    "app-templates": 1,
    "shop-templates": 0,
    themes: 17,
    typography: 584,
    hooks: 102,
  },
} as const;
