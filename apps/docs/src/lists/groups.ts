// Written by `npm run sync` from the pieces' own files. Don't edit it.

interface Group {
  title: string;
  count: number;
}

/** The categories of the drawn icons, by the end of each one's address. */
export const iconGroups: Readonly<Record<string, Group>> = {
  ai: { title: "AI", count: 27 },
  arrows: { title: "Arrows", count: 51 },
  audio: { title: "Audio", count: 25 },
  buildings: { title: "Buildings", count: 26 },
  business: { title: "Business", count: 24 },
  charts: { title: "Charts", count: 28 },
  commerce: { title: "Commerce", count: 80 },
  communication: { title: "Communication", count: 115 },
  connectivity: { title: "Connectivity", count: 24 },
  data: { title: "Data", count: 24 },
  design: { title: "Design", count: 74 },
  development: { title: "Development", count: 26 },
  devices: { title: "Devices", count: 27 },
  education: { title: "Education", count: 24 },
  fashion: { title: "Fashion", count: 26 },
  files: { title: "Files", count: 98 },
  food: { title: "Food", count: 33 },
  games: { title: "Games", count: 25 },
  health: { title: "Health", count: 26 },
  home: { title: "Home", count: 49 },
  interface: { title: "Interface", count: 51 },
  layout: { title: "Layout", count: 27 },
  mail: { title: "Mail", count: 33 },
  maps: { title: "Maps", count: 25 },
  math: { title: "Math", count: 26 },
  media: { title: "Media", count: 72 },
  nature: { title: "Nature", count: 25 },
  people: { title: "People", count: 111 },
  security: { title: "Security", count: 26 },
  sports: { title: "Sports", count: 24 },
  status: { title: "Status", count: 25 },
  text: { title: "Text", count: 53 },
  time: { title: "Time", count: 51 },
  tools: { title: "Tools", count: 25 },
  transport: { title: "Transport", count: 26 },
  travel: { title: "Travel", count: 24 },
  weather: { title: "Weather", count: 26 },
  work: { title: "Work", count: 24 },
};

/** The groups of CSS variables, by the end of each one's address. */
export const variableGroups: Readonly<Record<string, Group>> = {
  colors: { title: "Colours", count: 26 },
  tones: { title: "Tones", count: 46 },
  roles: { title: "Surfaces, words and parts", count: 40 },
  charts: { title: "Chart colours", count: 61 },
  "chart-shapes": { title: "Chart shapes", count: 6 },
  glow: { title: "Glow", count: 3 },
  shape: { title: "Corners and shadows", count: 2 },
  effects: { title: "Effects", count: 55 },
  layout: { title: "Space, size, corner and line", count: 62 },
  text: { title: "Text styles", count: 60 },
  type: { title: "Type", count: 48 },
  motion: { title: "Motion", count: 30 },
  layers: { title: "Layers", count: 13 },
  "code-colors": { title: "Code", count: 17 },
  sidebar: { title: "Sidebar", count: 8 },
  components: { title: "Components", count: 159 },
};
