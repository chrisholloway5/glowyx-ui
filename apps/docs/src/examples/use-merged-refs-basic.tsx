"use client";

import { Button, Input, useMergedRefs } from "glowyx-ui";
import { type ComponentPropsWithoutRef, forwardRef, useRef } from "react";

/** A field with a button that empties it. It needs the input, and so may whoever uses it. */
const SearchField = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<typeof Input>>(
  function SearchField(props, forwardedRef) {
    const own = useRef<HTMLInputElement>(null);
    const ref = useMergedRefs(forwardedRef, own);

    function clear() {
      if (!own.current) return;
      own.current.value = "";
      own.current.focus();
    }

    return (
      <div className="flex gap-2">
        <Input ref={ref} type="search" {...props} />
        <Button variant="outline" onClick={clear}>
          Clear
        </Button>
      </div>
    );
  },
);

export default function UseMergedRefsBasic() {
  const field = useRef<HTMLInputElement>(null);

  function searchAgain() {
    // Marking the text doesn't bring the focus along in every browser.
    field.current?.focus();
    field.current?.select();
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <SearchField ref={field} aria-label="Search recipes" defaultValue="Plum cake" />
      <Button variant="secondary" onClick={searchAgain}>
        Search for something else
      </Button>
    </div>
  );
}
