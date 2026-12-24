"use client";

import {
  Button,
  edgeInsetStyle,
  Field,
  FieldLabel,
  Input,
  useDismissed,
  useEdgeInset,
} from "glowyx-ui";
import { useRef, useState } from "react";

const fields = ["Name", "Street", "Town", "Postcode", "Phone", "Email"];

// In an app these are fixed to the window: write "fixed" for "absolute", and leave out the container.
const bar =
  "absolute inset-x-0 bottom-[var(--glowyx-inset-before,0px)] flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2 text-card-foreground text-sm transition-[bottom] duration-150 motion-reduce:transition-none";

export default function UseEdgeInsetBasic() {
  const page = useRef<HTMLDivElement>(null);
  const [changed, setChanged] = useState(false);
  const { dismissed, dismiss, restore } = useDismissed(undefined);
  const cookies = useEdgeInset("bottom", { container: page });
  const save = useEdgeInset("bottom", { container: page, order: 1 });
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="relative h-96 overflow-hidden rounded-lg border border-border">
        <div ref={page} className="h-full overflow-y-auto">
          <form
            aria-label="Address"
            className="flex flex-col gap-4 p-4 pb-[calc(var(--glowyx-inset-bottom,0px)+4rem)]"
            onSubmit={(event) => {
              event.preventDefault();
              setChanged(false);
            }}
          >
            {fields.map((name) => (
              <Field key={name}>
                <FieldLabel>{name}</FieldLabel>
                <Input onChange={() => setChanged(true)} />
              </Field>
            ))}
            {changed ? (
              <div ref={save} className={bar}>
                Unsaved changes
                <Button size="sm" type="submit">
                  Save
                </Button>
              </div>
            ) : null}
          </form>
          {dismissed ? null : (
            <section ref={cookies} aria-label="Cookies" className={bar}>
              We count visits with one cookie.
              <Button size="sm" variant="outline" onClick={dismiss}>
                OK
              </Button>
            </section>
          )}
          <Button
            variant="secondary"
            className="absolute end-4 mb-3 shadow-md transition-[bottom] duration-150 motion-reduce:transition-none"
            style={edgeInsetStyle("bottom")}
          >
            Help
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setChanged(true)}>
          Change something
        </Button>
        <Button size="sm" variant="outline" onClick={restore}>
          Show the cookie bar
        </Button>
      </div>
    </div>
  );
}
