/** The screens on which templates are shown and photographed. */
export const screens = {
  desktop: { title: "Desktop", width: 1280, height: 800 },
  tablet: { title: "Tablet", width: 768, height: 1024 },
  phone: { title: "Phone", width: 360, height: 740 },
} as const;

export type Screen = keyof typeof screens;
export type ScreenWidth = (typeof screens)[Screen]["width"];

export const screenNames = Object.keys(screens) as readonly Screen[];

export const isScreen = (name: string | undefined): name is Screen =>
  name !== undefined && Object.hasOwn(screens, name);
