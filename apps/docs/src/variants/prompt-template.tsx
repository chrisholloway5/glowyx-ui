import { PromptTemplate } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type promptTemplate from "../content/items/prompt-template.ts";

export default function PromptTemplateVariant({
  layout,
  size,
  state,
}: CombinationOf<typeof promptTemplate>) {
  return (
    <PromptTemplate
      layout={layout}
      size={size}
      template="Write a {tone} reply to {name}."
      fields={{ tone: { options: ["friendly", "formal"] } }}
      defaultValues={state === "filled" ? { tone: "friendly", name: "Ada" } : {}}
      showMissing={state === "invalid"}
      className="w-72 max-w-full"
    />
  );
}
