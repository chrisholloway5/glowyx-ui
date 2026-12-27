import type { MediaBackdropOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const mediaBackdropProps: PropDocs<MediaBackdropOwnProps> = {
  src: {
    type: "string",
    description: "The address of a silent film, which runs again and again.",
  },
  sources: {
    type: "readonly { src: string; type?: string; media?: string }[]",
    description:
      "More films, each for some screens or in one format. The browser takes the first one that suits it, and src when none of them does.",
  },
  poster: {
    type: "string",
    description:
      "The address of the picture that stands until the film runs, and wherever it doesn't.",
  },
  picture: {
    type: "ReactElement",
    description:
      "A picture without a film, or in place of poster: an <img>, a <picture>, or your framework's image component.",
  },
  scrim: {
    type: '"none" | "even" | "bottom" | "start" | "center" | "vignette"',
    default: '"even"',
    description:
      "Where the page's own colour lies over the picture, so that words can be read: all over, at the bottom, at the side where a line begins, in the middle, or round the edge, which is no place for words.",
  },
  scrimStrength: {
    type: '"soft" | "medium" | "strong"',
    default: '"medium"',
    description:
      "How much of the picture it hides. Under medium text keeps a contrast of 4.5:1 over any picture, under strong muted text does too, and under soft neither.",
  },
  treatment: {
    type: '"none" | "muted" | "duotone" | "blurred"',
    default: '"none"',
    description:
      "What becomes of its colours: half as strong, two colours of the theme, or nothing but light and colour.",
  },
  position: {
    type: "string",
    default: '"center"',
    description:
      'Which part is seen where the box has another shape, as CSS writes an object-position: "top", "30% 60%".',
  },
  load: {
    type: '"visible" | "eager"',
    default: '"visible"',
    description:
      "When picture and film are fetched: as they come near the screen, or with the page, for the top of a page.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds the film where it is. It goes on from there.",
  },
  onError: {
    type: "(event: SyntheticEvent<HTMLVideoElement>) => void",
    description: "Called when no film can be played. The picture stays.",
  },
};

export default {
  kind: "effect",
  id: "media-backdrop",
  title: "Media Backdrop",
  description: "A picture or a silent film that fills a section, with words readable on top.",
  category: "background-effects",
  keywords: [
    "background video",
    "video hero",
    "background image",
    "cover image",
    "overlay",
    "scrim",
    "duotone",
  ],
  imports: [
    "Backdrop",
    "BackdropContent",
    "BackdropLayer",
    "BackdropPause",
    "Heading",
    "MediaBackdrop",
    "Text",
  ],
  usage: `export function Opening() {
  return (
    <Backdrop height="hero">
      <BackdropLayer>
        <MediaBackdrop src="/harbour.mp4" poster="/harbour.jpg" load="eager" />
      </BackdropLayer>
      <BackdropContent>
        <Heading level={1}>The last ferry is the best one</Heading>
        <Text size="lead" tone="default">Every evening at nine, from May to September.</Text>
      </BackdropContent>
      <BackdropPause />
    </Backdrop>
  );
}`,
  notes: [
    {
      id: "words",
      title: "Words on top",
      text: "The veil is there because you don't know every frame of a film, nor the next picture that somebody puts in. With `medium`, text keeps 4.5:1 even over a white or a black frame, and so does muted text with `strong`: a `Text` of size `lead` is muted until its `tone` says `default`. With `soft`, text can fall to 2.1:1: take it for a calm picture that you have looked at in both modes. `start`, `bottom` and `center` are that thick only where the words are expected, and clear further away: 44rem from the side, which is a BackdropContent, 20rem from the bottom, or both of them round the middle. Give words that need more or less room their own two numbers, or take `even`.",
    },
    {
      id: "white-words",
      title: "White words in both modes",
      text: "The veil has the colour of the page, so it is light by day and dark by night. For white words on a dark picture in both modes, make the Backdrop a dark one.",
      code: '<Backdrop surface="dark" height="hero">\n  <BackdropLayer>\n    <MediaBackdrop poster="/night.jpg" scrim="bottom" />\n  </BackdropLayer>\n  …\n</Backdrop>',
    },
    {
      id: "films",
      title: "A smaller film for a phone",
      text: "A short film without a sound track is enough: nobody hears it, and it runs in a loop. List the film for narrow screens first, and give each format its `type`. No words may be part of a film, because nobody can have them read out.",
      code: '<MediaBackdrop\n  poster="/harbour.jpg"\n  sources={[\n    { src: "/harbour-phone.mp4", media: "(max-width: 40rem)" },\n    { src: "/harbour.webm", type: "video/webm" },\n  ]}\n  src="/harbour.mp4"\n/>',
    },
    {
      id: "next-image",
      title: "With an image component",
      text: "`picture` takes the image component of your framework, which picks a size for each screen. This is the one of Next.js.",
      code: '<MediaBackdrop\n  picture={<Image src={harbour} alt="" fill sizes="100vw" priority />}\n/>',
    },
  ],
  examples: [
    "media-backdrop-picture",
    "media-backdrop-video",
    "media-backdrop-start",
    "media-backdrop-duotone",
  ],
  exampleTitles: {
    "media-backdrop-picture": "A picture at the top of a page",
    "media-backdrop-video": "A film, with white words in both modes",
    "media-backdrop-start": "Words on one side, the picture on the other",
    "media-backdrop-duotone": "In the theme's colours",
  },
  props: [{ component: "MediaBackdrop", rows: mediaBackdropProps, inherits: renderNote("div") }],
  variables: [
    {
      name: "--glowyx-media-backdrop-width",
      default: "44rem",
      description:
        "The room that the words take from the side, or in the middle, their margin included.",
      part: ">div",
    },
    {
      name: "--glowyx-media-backdrop-height",
      default: "max(20rem, 104rem - 400vw)",
      description:
        "The room that they take from the bottom, or in the middle: 20rem, and more on a phone with large text.",
      part: ">div",
    },
  ],
  panel: {
    controls: {
      // The drawing of the example stays in the middle, and it is there already.
      MediaBackdrop: { position: false, load: false },
    },
  },
  variants: {
    axes: {
      scrim: ["none", "even", "bottom", "start", "center", "vignette"],
      scrimStrength: ["soft", "medium", "strong"],
      treatment: ["none", "muted", "duotone", "blurred"],
    },
    except: [
      {
        when: { scrim: ["none"], scrimStrength: ["soft", "strong"] },
        why: "No veil, no strength.",
      },
      {
        when: {
          treatment: ["muted", "duotone", "blurred"],
          scrim: ["none", "bottom", "start", "center", "vignette"],
        },
        why: "A treatment changes the picture alone, so it is drawn under the even veil.",
      },
      {
        when: { treatment: ["muted", "duotone", "blurred"], scrimStrength: ["soft", "strong"] },
        why: "A treatment changes the picture alone, so it is drawn under the medium veil.",
      },
    ],
  },
  accessibility:
    "It is decoration: hidden from screen readers, and clicks pass through it. When a picture matters, put it into the content with a text of its own. A film runs for longer than five seconds, so people need a way to stop it: BackdropPause, or one button for the whole page. In forced colours and on paper there is no picture, and the words stand on the plain page.",
  motion:
    "The film is fetched when it comes near the screen, fades in over the picture once it runs, and stops while it is off screen, in a hidden tab or paused. With reduced motion, or where the browser says that the visitor saves data, it isn't fetched at all, and the picture stays. It stays too when a phone in its power-saving mode doesn't let a film start. A `blurred` film is drawn anew in every frame: a blurred picture costs far less.",
} as const satisfies Item;
