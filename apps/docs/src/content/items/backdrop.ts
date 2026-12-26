import type { BackdropContentOwnProps, BackdropOwnProps, BackdropPauseOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const backdropProps: PropDocs<BackdropOwnProps> = {
  height: {
    type: '"auto" | "hero" | "screen"',
    default: '"auto"',
    description:
      "How high it is at least: hero is 44rem or four fifths of the window, whichever is less, and screen the whole window. What it holds may make it higher.",
  },
  surface: {
    type: '"background" | "card" | "muted" | "dark" | "light"',
    default: '"background"',
    description:
      "The ground below the effects. dark and light hold in both modes, and turn the colours of everything inside.",
  },
  fixed: {
    type: "boolean",
    default: "false",
    description: "Leaves the layers where they are while the page scrolls over them.",
  },
  paused: {
    type: "boolean",
    description: "Whether its effects stand still, when you hold that yourself.",
  },
  defaultPaused: {
    type: "boolean",
    default: "false",
    description: "Whether they stand still at first.",
  },
  onPausedChange: {
    type: "(paused: boolean) => void",
    description: "Called when its button asks for the other state.",
  },
  storageKey: {
    type: "string",
    description: "Remembers a pause under this name in the browser.",
  },
};

const contentProps: PropDocs<BackdropContentOwnProps> = {
  align: {
    type: '"start" | "center" | "end"',
    default: '"start"',
    description: "Where the words stand.",
  },
  panel: {
    type: '"none" | "soft" | "glass"',
    default: '"none"',
    description:
      "A ground for words that don't stand in the quiet zone of an effect: soft has no edge, glass is a pane with a border.",
  },
};

const pauseProps: PropDocs<BackdropPauseOwnProps> = {
  position: {
    type: '"bottom-end" | "bottom-start" | "top-end"',
    default: '"bottom-end"',
    description: "The corner.",
  },
};

export default {
  kind: "component",
  id: "backdrop",
  title: "Backdrop",
  description: "A part of a page with an effect or a picture behind its content.",
  category: "layout",
  keywords: ["hero background", "animated background", "layers", "z-index", "glass", "overlay"],
  imports: [
    "Aurora",
    "Backdrop",
    "BackdropContent",
    "BackdropLayer",
    "BackdropPause",
    "Heading",
    "Text",
  ],
  usage: `export function Opening() {
  return (
    <Backdrop height="hero">
      <BackdropLayer>
        <Aurora />
      </BackdropLayer>
      <BackdropContent align="center">
        <Heading level={1}>A choir for people who can't sing yet</Heading>
        <Text size="lead">Mondays at seven in the old boat house.</Text>
      </BackdropContent>
      <BackdropPause />
    </Backdrop>
  );
}`,
  examples: [
    "backdrop-hero",
    "backdrop-picture",
    "backdrop-two-layers",
    "backdrop-dark-band",
    "backdrop-whole-page",
  ],
  exampleTitles: {
    "backdrop-hero": "The opening of a page",
    "backdrop-picture": "A picture, and words on glass",
    "backdrop-two-layers": "Two layers",
    "backdrop-dark-band": "A dark band in both modes",
    "backdrop-whole-page": "Behind a page that scrolls",
  },
  notes: [
    {
      id: "in-a-section",
      title: "In a Section",
      text: "Let a Section take its place, and the words stand in line with the rest of your site. `separate` keeps the section's space, since its ground is its own.",
      code: "<Backdrop render={<Section separate />}>\n  <BackdropLayer>\n    <GridPattern />\n  </BackdropLayer>\n  <SectionTitle>Mondays at seven</SectionTitle>\n  <BackdropPause />\n</Backdrop>",
    },
    {
      id: "how-many",
      title: "How many layers",
      text: "Two that move are the most: each is made to leave the words readable alone, and their colours add up. The first in the code lies at the back.",
    },
    {
      id: "fixed",
      title: "Behind the whole page",
      text: "With `fixed` put Backdrop around everything else, inside `body`. Nothing around it may have a transform, or the layers stay in that and not in the window. They are as high as a phone's window without its address bar, so that nothing changes size when the bar goes.",
    },
  ],
  props: [
    { component: "Backdrop", rows: backdropProps, inherits: partsNote },
    { component: "BackdropContent", rows: contentProps },
    {
      component: "BackdropPause",
      rows: pauseProps,
      inherits: {
        text: "Is outline and iconOnly unless you say otherwise, and takes every prop of",
        label: "PauseMotionButton",
        href: "/docs/components/pause-motion/",
      },
    },
  ],
  variants: {
    axes: {
      surface: ["background", "card", "muted", "dark", "light"],
      align: ["start", "center", "end"],
      panel: ["none", "soft", "glass"],
    },
    except: [
      {
        when: { surface: ["card", "muted", "dark", "light"], align: ["center", "end"] },
        why: "The words stand the same way on every surface.",
      },
      {
        when: { panel: ["soft", "glass"], align: ["center", "end"] },
        why: "A panel is the same wherever it stands.",
      },
    ],
  },
  accessibility:
    'Screen readers pass over the layers, so say in words what a picture tells. Make it a section with a name if it is a part of the page of its own: `render={<section aria-labelledby="…" />}`. Muted words keep a contrast of 4.5:1 over each of our effects in its quiet zone; over a picture put them on a panel. What moves needs a way to stop it: BackdropPause, or one button for the whole page.',
  motion:
    "Only its effects move, and they wait while nobody sees them. With reduced motion they stand still.",
  variables: [
    {
      name: "--glowyx-backdrop-panel-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the panel of glass.",
      part: "backdrop-content",
    },
  ],
} as const satisfies Item;
