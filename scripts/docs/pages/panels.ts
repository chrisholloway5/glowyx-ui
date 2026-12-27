import { isDrawn } from "../../../apps/docs/src/content/kinds.ts";
import { entryOf } from "../../../apps/docs/src/content/snippets.ts";
import type { Control } from "../../../apps/docs/src/site/panel/control.ts";
import { type FoundPanel, findPanel } from "../panel/scene.ts";
import { moduleOf, templateOf } from "../panel/template.ts";
import { HEAD } from "./route.ts";
import type { PageWriter } from "./types.ts";

/** A control as code: a preset's value is what the entry wrote, not a text of it. */
function controlCode(control: Control): string {
  const { presets, ...plain } = control;
  if (!presets) return JSON.stringify(plain);
  const values = Object.entries(presets).map(
    ([name, [, code]]) => `${JSON.stringify(name)}: [${code}, ${JSON.stringify(code)}]`,
  );
  return `{ ...${JSON.stringify(plain)}, presets: { ${values.join(", ")} } }`;
}

/** The module of one panel. */
function panelFile({ item, controls, read, stage, moves }: FoundPanel): string {
  const parts = new Set(controls.map(({ part }) => part));
  if (moves?.part) parts.add(moves.part);
  const scene = moduleOf(
    read,
    parts,
    (part, name) => `__controlled(${JSON.stringify(part)}, ${name})`,
  );
  const props = [
    `title={${JSON.stringify(item.title)}}`,
    `stage=${JSON.stringify(stage)}`,
    "controls={__controls}",
    "template={__template}",
    ...(moves ? [`moves={${JSON.stringify(moves)}}`] : []),
  ];
  // The site has a Toaster for all of its pages. It steps aside for the scene's.
  const toaster = read.names.includes("Toaster");
  return `"use client";

${HEAD}
import type { Control as __Control } from "../../site/panel/control.ts";
import { controlled as __controlled } from "../../site/panel/controlled.tsx";
import { Panel as __Panel } from "../../site/panel/panel.tsx";
import type { Template as __Template } from "../../site/panel/print.ts";
${toaster ? 'import { OwnToaster as __OwnToaster } from "../../site/site-toaster.tsx";\n' : ""}${scene.code.trimEnd()}

const __controls: readonly __Control[] = [
${controls.map((control) => `  ${controlCode(control)},`).join("\n")}
];

const __template: __Template = ${JSON.stringify(templateOf(read, parts))};

export { __controls as controls, __template as template, ${scene.component} as Scene };

export default function __Page() {
  return (
    <__Panel ${props.join(" ")}>
      <${scene.component} />${toaster ? "\n      <__OwnToaster />" : ""}
    </__Panel>
  );
}
`;
}

/** The type of everything that a control can give. */
function valueType({ kind, options, start, presets }: Control): string {
  if (presets) {
    return Object.values(presets)
      .map(([, code]) => code)
      .join(" | ");
  }
  if (options) return options.map((option) => JSON.stringify(option)).join(" | ");
  if (kind === "switch") return "boolean";
  if (kind === "slider" || kind === "number") return "number";
  if (Array.isArray(start)) return `readonly [${start.map(() => "string").join(", ")}]`;
  return "string";
}

/**
 * Types and no code: one line for each control, with all that it can give. A row of a props table
 * that says something its component doesn't take fails the type check here.
 */
function typesFile(panels: readonly FoundPanel[]): string {
  const controls = panels.flatMap((panel) => panel.controls);
  const parts = new Map<string, Set<string>>();
  for (const { item, controls } of panels) {
    const from = entryOf(item);
    const names = parts.get(from) ?? new Set();
    for (const { part } of controls) names.add(part);
    parts.set(from, names);
  }
  return `${HEAD}
import type { ComponentProps, ElementType } from "react";
${[...parts]
  .sort(([a], [b]) => (a < b ? -1 : 1))
  .map(
    ([from, names]) =>
      `import type {\n${[...names]
        .sort()
        .map((name) => `  ${name},`)
        .join("\n")}\n} from "${from}";`,
  )
  .join("\n")}

type Takes<C extends ElementType, P extends Partial<ComponentProps<C>>> = P;

${controls
  .map(
    (control, index) =>
      `export type _${index + 1} = Takes<typeof ${control.part}, { ${JSON.stringify(control.prop)}: ${valueType(control)} }>;`,
  )
  .join("\n")}
`;
}

/** The live panel of each drawn piece, generated/panels/<id>.tsx, and the types that hold it to the props. */
export const panels: PageWriter = (all) => {
  const found = all.filter(isDrawn).flatMap((item) => findPanel(item) ?? []);
  if (found.length === 0) return new Map();
  return new Map([
    ...found.map((panel) => [`generated/panels/${panel.item.id}.tsx`, panelFile(panel)] as const),
    ["generated/panel-types.ts", typesFile(found)] as const,
  ]);
};
