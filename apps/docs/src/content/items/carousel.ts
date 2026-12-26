import type { CarouselIndicatorOwnProps, CarouselOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const carousel: PropDocs<CarouselOwnProps> = {
  label: {
    type: "string",
    required: true,
    description:
      'What the slides are about, such as "Rooms". A screen reader says it on the way in.',
  },
  index: {
    type: "number",
    description:
      "The slide that shows, counted from 0, when you hold it yourself. With several in view it is the first of them.",
  },
  defaultIndex: { type: "number", default: "0", description: "The slide it begins with." },
  onIndexChange: {
    type: "(index: number) => void",
    description: "Called with the slide that shows now, after a swipe too.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Which way it goes. A vertical one is 24rem high, or as high as a class on its viewport says.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where a slide comes to rest. The first and the last one stay at the edges.",
  },
  perView: {
    type: "Responsive<number>",
    default: "1",
    description: "How many slides are in view. With 1.2 the next one peeps in.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "4",
    description: "The room between the slides. A number counts quarter rems.",
  },
  respondTo: {
    type: '"screen" | "container"',
    default: '"screen"',
    description:
      "Whether the widths in the other props are widths of the screen or of the nearest container around it.",
  },
  perMove: {
    type: 'number | "page"',
    default: "1",
    description:
      "How many slides one press goes on by, which is also how far the dots are apart. page is all that are wholly in view.",
  },
  loop: {
    type: "boolean",
    default: "false",
    description: "Goes on with the first one after the last, and back.",
  },
  transition: {
    type: '"slide" | "fade"',
    default: '"slide"',
    description: "fade lays the slides on each other, always one at a time.",
  },
  snap: {
    type: "boolean",
    default: "true",
    description: "Whether a swipe ends with a slide in its place. Without it a row rests anywhere.",
  },
  autoHeight: {
    type: "boolean",
    default: "false",
    description:
      "Makes it as high as the slide that shows, in place of the highest one. What is below it then moves.",
  },
  controls: {
    type: '"overlay" | "below"',
    default: '"overlay"',
    description:
      "Where the two buttons are: over the ends of the slides, or in a line below them. For a vertical one that is a column beside them. Set below also for buttons that you put into an element of your own.",
  },
  interval: {
    type: "number",
    description:
      "How long each slide stays, in milliseconds, for slides that move on by themselves. It needs a CarouselRotation.",
  },
  labels: {
    type: "Partial<CarouselLabels>",
    description: "The words it says, for another language.",
  },
};

const indicator: PropDocs<CarouselIndicatorOwnProps> = {
  variant: {
    type: '"dots" | "bars" | "thumbnails" | "count" | "progress"',
    default: '"dots"',
    description:
      "Dots and bars lead to the places at which it stops, thumbnails to each slide. count says 3 of 8, and progress is a thin line that shows how far along it is.",
  },
  placement: {
    type: '"below" | "over"',
    default: '"below"',
    description: "over lays it on the lower edge of the slides, to be seen on any picture.",
  },
  renderThumbnail: {
    type: "(index: number) => ReactNode",
    description:
      "Draws the picture of the slide with this number, counted from 0. Its alt is the name of the button.",
  },
};

export default {
  kind: "component",
  id: "carousel",
  title: "Carousel",
  description: "A row of slides to swipe, press or key through, one or several at a time.",
  category: "media",
  keywords: [
    "slider",
    "slideshow",
    "image slider",
    "swipe",
    "gallery",
    "testimonial slider",
    "scroll snap",
  ],
  imports: [
    "Carousel",
    "CarouselIndicator",
    "CarouselNext",
    "CarouselPrevious",
    "CarouselSlide",
    "CarouselViewport",
  ],
  usage: `<Carousel label="Rooms">
  <CarouselViewport>
    <CarouselSlide>
      <img src="/front-room.jpg" alt="The front room, with a window over the harbour" />
    </CarouselSlide>
    <CarouselSlide>
      <img src="/studio.jpg" alt="The studio under the roof" />
    </CarouselSlide>
  </CarouselViewport>
  <CarouselPrevious />
  <CarouselNext />
  <CarouselIndicator />
</Carousel>`,
  examples: [
    "carousel-basic",
    "carousel-several",
    "carousel-thumbnails",
    "carousel-rotation",
    "carousel-peek",
    "carousel-vertical",
  ],
  exampleTitles: {
    "carousel-several": "Several in view, and buttons beside the heading",
    "carousel-thumbnails": "Small pictures as buttons",
    "carousel-rotation": "Moving on by itself, with a button that stops it",
    "carousel-peek": "The neighbours peep in",
  },
  panel: {
    example: "carousel-basic",
    stage: "wide",
    controls: {
      Carousel: {
        index: false,
        defaultIndex: false,
        // Its pictures are as wide as the page, and so higher than an upright one.
        orientation: false,
        respondTo: false,
        interval: false,
        perView: { range: [1, 3, 0.2] },
        gap: { range: [0, 12, 1] },
        perMove: { options: [1, 2, "page"] },
      },
    },
  },
  notes: [
    {
      id: "how-it-moves",
      title: "How it moves",
      text: "The browser scrolls it, so a swipe feels as everywhere else on the device, and it works before any script has run. The buttons, the dots and the arrow keys lead to the same places. A jump from the first slide to the fifth stops at none on the way, and only the row itself moves, never the page. With a mouse the slides can't be dragged, since that gets in the way of links and of marking text. With `fade` nothing scrolls, and there a drag counts as a swipe.",
    },
    {
      id: "slides",
      title: "Slides that come and go",
      text: "Each child of CarouselViewport is one slide, also in a fragment or a list. A component of yours may be a child if it draws one CarouselSlide. When slides are added or taken away, the one that shows stays, whatever its number is then. When all slides fit into the view, the buttons and the dots go.",
    },
    {
      id: "how-many",
      title: "How many are in view",
      text: "`perView` can be another number at each width. For slides of different widths give each one a class such as `basis-1/2` or `basis-auto`. The viewport is a little larger than the slides, by at most as much as the gap, so that rings and shadows aren't cut off. If it goes from edge to edge of the screen, set `gap={0}`.",
      code: '<Carousel label="Courses" perView={{ base: 1.15, sm: 2, lg: 3 }} perMove="page">\n  …\n</Carousel>',
    },
    {
      id: "own-controls",
      title: "Controls of your own",
      text: "`useCarousel` gives the number of the slide, how many there are, the places at which it stops, and what moves it. Call it in a component inside the Carousel. What you put before the viewport is shown above the slides, and what you put after it below them.",
      code: "function BackToTheStart() {\n  const { index, goTo } = useCarousel();\n  return index > 0 && <Button onClick={() => goTo(0)}>Back to the first</Button>;\n}",
    },
    {
      id: "by-itself",
      title: "Slides that move on by themselves",
      text: "Give an `interval`, and put a CarouselRotation first. It goes round once. It waits while the pointer is on it, while it is out of view and while the tab is hidden. When somebody presses in it or comes in with the keyboard it stops for good, until they start it again. Think twice: most people see only the first slide, so what matters belongs there, or beside each other on the page.",
      code: '<Carousel label="What customers say" interval={8000} transition="fade" controls="below">\n  <CarouselRotation />\n  <CarouselViewport>…</CarouselViewport>\n</Carousel>',
    },
    {
      id: "own-number",
      title: "When you hold the number",
      text: "With `index` it shows the slide you say. A swipe has already moved the row when `onIndexChange` tells you: if you keep the old number, the row goes back after half a second.",
    },
    {
      id: "which-one",
      title: "Carousel, Scroll Row or Lightbox",
      text: "For filters, tags or cards in a row without dots and numbers, use Scroll Row. To show pictures large over the page, use Lightbox.",
    },
  ],
  props: [
    {
      component: "Carousel",
      rows: { ...carousel, render: renderRow, className: classNameRow },
      inherits: partsNote,
    },
    {
      component: "CarouselViewport",
      rows: {
        children: { type: "ReactNode", description: "The slides, each a child of its own." },
        render: renderRow,
        className: classNameRow,
      },
      inherits: renderNote("div"),
    },
    {
      component: "CarouselSlide",
      rows: {
        "aria-label": {
          type: "string",
          description: "Its name for a screen reader, in place of 3 of 8.",
        },
        render: renderRow,
        className: classNameRow,
      },
      inherits: renderNote("div"),
    },
    {
      component: "CarouselIndicator",
      rows: { ...indicator, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "CarouselPrevious, CarouselNext, CarouselRotation",
      rows: {
        children: { type: "ReactNode", description: "Another icon." },
        render: renderRow,
        className: classNameRow,
      },
      inherits: renderNote("button"),
    },
  ],
  variants: {
    axes: {
      indicator: ["none", "dots", "bars", "thumbnails", "count", "progress"],
      placement: ["below", "over"],
      controls: ["overlay", "below"],
      orientation: ["horizontal", "vertical"],
    },
    except: [
      { when: { indicator: ["none"], placement: ["over"] }, why: "There is nothing to place." },
      {
        when: { placement: ["over"], controls: ["below"] },
        why: "What is over the slides looks the same wherever the buttons are.",
      },
      {
        when: { placement: ["over"], orientation: ["vertical"], indicator: ["thumbnails"] },
        why: "Small pictures in a column would cover the slide.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes to the slides as a whole, to what is in those that show, and to the buttons around them.",
    },
    {
      keys: "Left arrow, Right arrow",
      action:
        "With the focus on the slides: the one on that side. In a vertical one it is Up and Down.",
    },
    { keys: "Home, End", action: "With the focus on the slides: the first and the last." },
  ],
  accessibility:
    'A named region that is called a carousel, with a group for each slide, named "3 of 8" unless you name it. The buttons keep the focus when pressed, also at an end, where they say that they are unavailable. Where one slide fills the view, the others can\'t be reached by Tab or a screen reader, and each new one is read out, but not while they move on by themselves. With several in view all stay reachable, the focus brings a slide in, and a press says the new place. Keys that are typed in a field of a slide stay there.',
  motion:
    "The row glides to where a button leads. With reduced motion it is there at once, slides change without fading, and nothing moves on by itself.",
  variables: [
    {
      name: "--glowyx-carousel-inset",
      default: "0.75rem",
      description: "How far from the edge the buttons and dots are that lie over the slides.",
      part: ["carousel-previous", "carousel-next", "carousel-indicator"],
    },
    {
      name: "--glowyx-carousel-thumbnail-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the small pictures.",
      part: "carousel-thumbnail",
    },
  ],
  size: {
    limit: 6_700,
    why: "It is seven parts: five indicators, two ways to move, a rotation that stops, and buttons that know when all fits.",
  },
} as const satisfies Item;
