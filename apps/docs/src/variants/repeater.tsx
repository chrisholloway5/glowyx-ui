import { Field, FieldError, FieldLabel, Input, Repeater, RepeaterItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type repeater from "../content/items/repeater.ts";

const links = [
  { title: "Notes", url: "example.com/notes" },
  { title: "Plan", url: "example.com/plan" },
];

export default function RepeaterVariant({
  layout,
  size,
  order,
  state,
}: CombinationOf<typeof repeater>) {
  return (
    <Repeater
      aria-label={`Links, ${layout}, ${size}, ${order}, ${state}`}
      layout={layout}
      size={size}
      order={order}
      itemLabel="Link"
      addLabel="Add a link"
      empty="No links yet."
      createItem={() => ({ title: "", url: "" })}
      defaultValue={state === "empty" ? [] : links}
      min={state === "at minimum" ? 2 : 0}
      max={state === "at maximum" ? 2 : undefined}
      disabled={state === "disabled"}
      className={layout === "row" ? "w-lg max-w-full" : "w-80 max-w-full"}
    >
      {(link, { index }) => (
        <RepeaterItem>
          <Field invalid={state === "invalid" && index === 1}>
            <FieldLabel>Title</FieldLabel>
            <Input size={size} defaultValue={link.title} />
            <FieldError>Another link has this title.</FieldError>
          </Field>
          <Field>
            <FieldLabel>Address</FieldLabel>
            <Input size={size} defaultValue={link.url} />
          </Field>
        </RepeaterItem>
      )}
    </Repeater>
  );
}
