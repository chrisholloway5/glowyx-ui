"use client";

import { Field, FieldLabel, Textarea, useMergedRefs } from "glowyx-ui";
import { type ComponentPropsWithoutRef, forwardRef, useCallback, useState } from "react";

const NoteBox = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<typeof Textarea>>(
  function NoteBox(props, forwardedRef) {
    const [height, setHeight] = useState<number>();

    // It watches the element while it is there, and returns what ends that.
    const watch = useCallback((element: HTMLTextAreaElement | null) => {
      if (!element) return;
      const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
      observer.observe(element);
      return () => observer.disconnect();
    }, []);

    return (
      <>
        <Textarea ref={useMergedRefs(forwardedRef, watch)} {...props} />
        <p className="text-muted-foreground text-sm tabular-nums">
          {height === undefined ? "Measuring" : `${height} px high`}
        </p>
      </>
    );
  },
);

export default function UseMergedRefsCleanup() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Note</FieldLabel>
      <NoteBox
        className="min-h-20 resize-y"
        defaultValue="Drag the corner, and the number below follows."
      />
    </Field>
  );
}
