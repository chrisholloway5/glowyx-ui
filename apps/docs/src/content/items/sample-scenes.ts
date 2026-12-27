import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-scenes",
  title: "Sample Scenes",
  description:
    "Small product pictures drawn in code, so sections look finished before you have shots.",
  exports: [
    "PhoneSceneProps",
    "SceneBoard",
    "SceneCalendar",
    "SceneChart",
    "SceneChat",
    "SceneChecklist",
    "SceneEditor",
    "SceneFlow",
    "SceneInbox",
    "SceneMap",
    "SceneOwnProps",
    "SceneProfile",
    "SceneProps",
    "SceneTable",
  ],
  size: {
    limit: 11_500,
    why: "It holds eleven pictures. An app brings those it uses, at about 3 kB for the first and 1 kB for each more.",
  },
} as const satisfies Item;
