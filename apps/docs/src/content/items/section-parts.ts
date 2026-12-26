import type {
  SectionActionsOwnProps,
  SectionHeaderOwnProps,
  SectionItemTitleOwnProps,
  SectionOwnProps,
  SectionPanelOwnProps,
  SectionTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sectionProps: PropDocs<SectionOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5",
    default: "2, or one below the section it stands in",
    description: "The level of its SectionTitle. A SectionItemTitle inside is one below.",
  },
  spacing: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The space above and below: 40, 64 or 80 px on a phone, 56, 96 or 144 px on a wide screen. A small one belongs to the section above it.",
  },
  tone: {
    type: '"default" | "muted" | "outlined" | "inverse" | "primary"',
    default: '"default"',
    description:
      "The ground: the page's own, a quiet band, two hairlines, a dark band in both modes, or the brand's colour. What stands in the last two takes the colours that go with them.",
  },
  width: {
    type: '"prose" | "sm" | "md" | "lg" | "xl" | "full"',
    default: '"lg"',
    description: "The most room its content takes, as Container has it.",
  },
  separate: {
    type: "boolean",
    default: "false",
    description:
      "Keeps all of its space beside a section of the same tone, for one that has a ground of its own, such as an effect.",
  },
};

const headerProps: PropDocs<SectionHeaderOwnProps> = {
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where the words stand.",
  },
  layout: {
    type: '"stack" | "split"',
    default: '"stack"',
    description:
      "split puts the text and the buttons on the other side from 48rem of width on, level with the end of the title. It goes with align start.",
  },
};

const titleProps: PropDocs<SectionTitleOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "How large it is, whatever its level: sm for a quiet one, lg for a statement with little below it.",
  },
};

const actionsProps: PropDocs<SectionActionsOwnProps> = {
  stretch: {
    type: "boolean",
    default: "false",
    description: "On a phone each button has a line of its own, as wide as the section.",
  },
};

const itemTitleProps: PropDocs<SectionItemTitleOwnProps> = {
  size: { type: '"sm" | "md" | "lg"', default: '"sm"', description: "How large it is." },
};

const panelProps: PropDocs<SectionPanelOwnProps> = {
  tone: {
    type: '"muted" | "outlined" | "inverse" | "primary"',
    default: '"muted"',
    description: "The surface. It changes the colours of what is in it, as Section's tone does.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space inside." },
  bleed: {
    type: "boolean",
    default: "false",
    description: "On a phone it runs to both edges of the screen, without corners.",
  },
};

export default {
  kind: "component",
  id: "section-parts",
  title: "Section Parts",
  description: "The width, space, ground and heading that every section of a website shares.",
  category: "layout",
  keywords: ["section", "landing page", "website", "band", "eyebrow", "panel", "heading level"],
  imports: ["Section", "SectionDescription", "SectionHeader", "SectionItemTitle", "SectionTitle"],
  usage: `export function Features() {
  return (
    <Section id="features">
      <SectionHeader align="center">
        <SectionTitle>What you get</SectionTitle>
        <SectionDescription>Three things take most of the work out of a rota.</SectionDescription>
      </SectionHeader>
      <div className="grid gap-8 @2xl:grid-cols-3">
        <div>
          <SectionItemTitle>Shifts</SectionItemTitle>
          <p>Copy last week, then change what is different.</p>
        </div>
      </div>
    </Section>
  );
}`,
  examples: [
    "section-parts-basic",
    "section-parts-headers",
    "section-parts-tones",
    "section-parts-panel",
  ],
  exampleTitles: {
    "section-parts-headers": "Three headers",
    "section-parts-tones": "Grounds",
    "section-parts-panel": "A panel",
  },
  notes: [
    {
      id: "space-between",
      title: "The space between two sections",
      text: "Two sections on the same ground share the space between them: it is the second one's, so `spacing` says how far a section stands from what is above it. A band keeps its space on both sides of its edge. Where a section has a ground of its own, from a class or an effect, add `separate`. To make all sections of a site airier or denser, set the variable `--glowyx-section-parts-rhythm` to a number.",
      code: ":root {\n  --glowyx-section-parts-rhythm: 0.8;\n}",
      lang: "css",
    },
    {
      id: "columns",
      title: "Columns inside",
      text: "A section is a container, so its content asks for the room in the section and not for the window's: `@2xl:` is a tablet, `@5xl:` a desktop. It then fits beside a sidebar too. In something that is a container itself, name the section: `@2xl/section:`.",
      code: '<ul className="grid gap-8 @2xl:grid-cols-2 @5xl:grid-cols-4">…</ul>',
    },
    {
      id: "to-the-edges",
      title: "To the edges",
      text: "The content stands in a Container, in line with a Navbar and a SiteFooter of the same `width`. A `ContainerBleed` in it goes over the margins.",
    },
    {
      id: "what-sticks",
      title: "What sticks to the top",
      text: "The head of a long table stays in view while its lines go by under it, so it needs the colour of the ground it stands on. In every tone, and in a SectionPanel, that is the variable `--glowyx-section-ground`.",
      code: '<thead className="sticky top-(--glowyx-inset-top,0px) bg-(--glowyx-section-ground)">…</thead>',
    },
    {
      id: "on-the-brand-colour",
      title: "On the brand's colour",
      text: "In `tone=\"primary\"` the two colours of the brand change places for everything inside: a Button is light with coloured words, and links, fields and focus rings take the light colour. Errors do too, since red on the brand's colour can't be read, so say in words what is wrong. What opens over the page, such as a menu, keeps the page's colours.",
    },
  ],
  props: [
    { component: "Section", rows: sectionProps, inherits: partsNote },
    { component: "SectionHeader", rows: headerProps },
    { component: "SectionTitle", rows: titleProps },
    { component: "SectionActions", rows: actionsProps },
    { component: "SectionItemTitle", rows: itemTitleProps },
    { component: "SectionPanel", rows: panelProps },
  ],
  variants: {
    axes: {
      tone: ["default", "muted", "outlined", "inverse", "primary"],
      align: ["start", "center"],
      spacing: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { align: ["center"], spacing: ["sm", "lg"] },
        why: "The space is the same wherever the words stand.",
      },
      {
        when: { tone: ["muted", "outlined", "inverse", "primary"], spacing: ["sm", "lg"] },
        why: "The space is the same on every ground.",
      },
    ],
  },
  accessibility:
    "A Section is a `section` with the name of its SectionTitle, so a screen reader lists it as a region. Without a title it is none, unless you give it an `aria-label`. The eyebrow is a paragraph and never a heading. Headings follow one after another: a SectionTitle is an h2, a SectionItemTitle an h3, and in a section with `headingLevel={3}`, or inside another section, one lower. A link to a section's `id` leaves room for a Navbar that stays on top. In forced colours, where grounds vanish, a panel has a border.",
  variables: [
    {
      name: "--glowyx-section-parts-rhythm",
      type: "number",
      default: "1",
      description: "Multiplies the space above and below every section.",
      part: "section",
    },
    {
      name: "--glowyx-section-parts-panel-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.75)",
      description: "The corner of a panel in a section.",
      part: "section-panel",
    },
  ],
} as const satisfies Item;
