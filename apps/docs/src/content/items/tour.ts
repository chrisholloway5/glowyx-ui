import type { TourProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<TourProps> = {
  steps: {
    type: "TourStep[]",
    required: true,
    description: "What it shows, in this order. The table below says what a step holds.",
  },
  open: { type: "boolean", description: "Whether it runs, when you keep that yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Begins by itself. With rememberAs, only for those who haven't seen it.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when it ends, whether somebody has finished or skipped it.",
  },
  step: {
    type: "string",
    description: "The id of the step it is at, when you keep that yourself.",
  },
  defaultStep: {
    type: "string",
    description: "The id of the step to begin with. By default the first.",
  },
  onStepChange: {
    type: "(step: string) => void",
    description: "Called with the id of the step people go to.",
  },
  onFinish: { type: "() => void", description: "Called when somebody went through to the end." },
  onSkip: {
    type: "(step: string) => void",
    description: "Called with the id of the step at which somebody left.",
  },
  onStepMissing: {
    type: "(step: string) => void",
    description: "Called for a step whose target didn't come. The tour goes on without that step.",
  },
  timeout: {
    type: "number",
    default: "3000",
    description: "How long it waits for a target, in milliseconds.",
  },
  rememberAs: {
    type: "string",
    description:
      "The name under which the browser keeps that somebody has finished or skipped it. It then doesn't begin by itself again.",
  },
  version: {
    type: "string | number",
    description: "Another one shows the tour again to those who have seen the last.",
  },
  overlay: {
    type: '"dim" | "none"',
    default: '"dim"',
    description:
      "dim darkens the rest of the page and closes it off. none draws only the ring, and the page can be used.",
  },
  progress: {
    type: '"dots" | "count" | "bar" | "none"',
    default: '"dots"',
    description:
      "How the card shows how far one is. With more than ten steps, dots become a count.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "How wide the card is: 16 or 20rem." },
  labels: {
    type: "Partial<TourLabels>",
    description:
      "The words on the card in your language: next, back, done, skip, wait, and step, a function that makes Step 2 of 5.",
  },
  children: {
    type: "ReactNode",
    description:
      "A TourSpotlight and a TourContent with parts of your own. Without them, the standard card.",
  },
};

export default {
  kind: "component",
  id: "tour",
  title: "Tour",
  description: "Leads people through a screen, step by step, with a light on each part.",
  category: "overlays",
  keywords: ["product tour", "onboarding", "walkthrough", "coach marks", "guide", "spotlight"],
  imports: ["Tour"],
  usage:
    'const steps = [\n  { id: "search", target: "#search", title: "Find anything", content: "By name or by date." },\n  { id: "new", target: "#new", title: "Add your own" },\n];\n\nexport function Page() {\n  return <Tour steps={steps} defaultOpen rememberAs="first-visit" />;\n}',
  examples: [
    "tour-basic",
    "tour-interactive",
    "tour-across-pages",
    "tour-welcome",
    "tour-own-card",
  ],
  exampleTitles: {
    "tour-basic": "Four parts of a screen",
    "tour-interactive": "Goes on when the person does it",
    "tour-across-pages": "From one page to the next",
    "tour-welcome": "Begins and ends in the centre",
    "tour-own-card": "With a card of your own",
  },
  notes: [
    {
      id: "once",
      title: "Show it once",
      text: "With `defaultOpen` and `rememberAs` the tour begins by itself, and after it was finished or skipped it doesn't come back in this browser. Give it another `version` when there is something new to see. To show it on demand, such as from a help menu, open it with `open`: that never asks whether it has been seen.",
      code: '<Tour steps={steps} defaultOpen rememberAs="first-visit" version={2} />',
    },
    {
      id: "missing-targets",
      title: "When a target isn't there",
      text: "The tour waits for it, and after 200 ms the card says so. A target that hasn't come after `timeout` is left out: the tour goes on in the direction the person was going, and `onStepMissing` tells you. Nothing is darkened before there is a card to read.",
    },
    {
      id: "other-pages",
      title: "Steps on other pages",
      text: "Put the Tour in the layout that stays, and change the page in `before`. If it returns a promise, the tour waits for that first and then for the target.",
      code: '{\n  id: "billing",\n  target: "#invoices",\n  title: "Your invoices",\n  before: () => router.push("/billing"),\n}',
    },
    {
      id: "dialogs",
      title: "Together with dialogs",
      text: "It doesn't begin while a modal dialog is open, and starts when that has closed. A Tour inside a dialog can run there.",
    },
  ],
  props: [
    { component: "Tour", rows: own },
    {
      component: "TourStep",
      rows: {
        id: {
          type: "string",
          required: true,
          description: "Its name. It stays the same when steps are put in or taken out.",
        },
        target: {
          type: "string | RefObject | (() => Element | null)",
          description:
            "What the light falls on: a selector, a ref, or a function that finds it. Without one the card is in the centre.",
        },
        title: { type: "ReactNode", required: true, description: "Names the card." },
        content: { type: "ReactNode", description: "The text under it." },
        side: {
          type: '"top" | "right" | "bottom" | "left" | "inline-start" | "inline-end"',
          default: '"bottom"',
          description: "The side of the target that the card stands on, while there is room.",
        },
        align: {
          type: '"start" | "center" | "end"',
          default: '"center"',
          description: "Where on that side it stands.",
        },
        padding: {
          type: "number",
          default: "6",
          description: "The room between the target and the edge of the light, in pixels.",
        },
        radius: {
          type: "number",
          description: "The corners of the light, in pixels. By default the target's own.",
        },
        interactive: {
          type: "boolean",
          default: "false",
          description: "Whether the target can be used. true by default with advanceOn.",
        },
        advanceOn: {
          type: '"click" | "change"',
          description:
            "Goes on as soon as the person has pressed the target, or has changed what is in it. A text counts when the field is left or Enter is pressed.",
        },
        before: {
          type: "() => void | Promise<unknown>",
          description: "What has to happen first, such as a change of the page.",
        },
      },
    },
    {
      component: "TourSpotlight",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
    {
      component: "TourContent",
      rows: {
        sideOffset: {
          type: "number",
          default: "8",
          description: "How far the card is from the light, in pixels.",
        },
        className: classNameRow,
      },
      inherits: {
        text: "Also takes the props of PopoverContent, but not those for its place. See",
        label: "Popover",
        href: "/docs/components/popover/",
      },
    },
    {
      component: "TourHeader, TourTitle, TourDescription, TourProgress, TourActions",
      rows: { className: classNameRow, render: renderRow },
      inherits: {
        text: "What you put in them takes the place of the step's own words and buttons. They also take the props of the parts of a popover. See",
        label: "Popover",
        href: "/docs/components/popover/",
      },
    },
    {
      component: "TourSkip",
      rows: {
        children: {
          type: "ReactNode",
          description: "Words for a button in the line. Without them it is a cross in the corner.",
        },
        className: classNameRow,
      },
      inherits: {
        text: "Also takes the props of Button. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  picture: { example: "tour-basic", press: "Show me around" },
  variants: {
    axes: {
      progress: ["dots", "count", "bar", "none"],
      overlay: ["dim", "none"],
      step: ["targeted", "centered"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: { step: ["centered"], overlay: ["none"] },
        why: "A step in the centre lights nothing, so without the veil it would be a card like any other.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes through the buttons of the card, and through the target if it can be used.",
    },
    { keys: "Enter, Space", action: "On Next goes on, on Back goes back." },
    {
      keys: "Escape",
      action: "Skips the tour, and the focus is where it was before. An open list closes first.",
    },
  ],
  accessibility:
    "The card is a dialog named by the title of the step and its place, such as Find any plant, Step 1 of 4. Each step moves the focus to its title, so a screen reader reads it. While the page is darkened the rest of it is inert: it can't be reached by Tab, by a press or by a screen reader. Only a target that is to be used can. The way out is always there, by Escape and by a button. At the end the focus goes back to where it came from. In forced colours the target has a ring in the colour of a selection.",
  motion:
    "The light glides to the next target in 250 ms, once that has been scrolled into view, and stays on it while people scroll. The card fades in. With reduced motion both are there at once.",
  size: {
    limit: 5_500,
    why: "It finds targets that come late, brings them into view, lights them and holds the focus there: a card alone would be a Popover.",
  },
  variables: [
    {
      name: "--glowyx-tour-width",
      default: "20rem",
      description: "How wide a step is.",
    },
    {
      name: "--glowyx-tour-light-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the light round what a step speaks of.",
    },
    {
      name: "--glowyx-tour-fill",
      type: "color",
      default: "var(--primary)",
      description: "The dot of the step that is shown, or the bar.",
    },
  ],
} as const satisfies Item;
