"use client";

import { Button, useScrollLock } from "glowyx-ui";
import { useRef, useState } from "react";

const pages = ["Rooms", "The garden", "Breakfast", "How to find us"];

export default function UseScrollLockBasic() {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useScrollLock(open);

  return (
    <>
      <Button
        onClick={() => {
          // The browser's own dialog holds the focus and hides the rest, but the page still scrolls.
          menu.current?.showModal();
          setOpen(true);
        }}
      >
        Open the menu
      </Button>
      <dialog
        ref={menu}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto overscroll-contain bg-background p-6 text-foreground sm:p-12"
      >
        <Button variant="outline" onClick={() => menu.current?.close()}>
          Close
        </Button>
        <ul className="mt-10 flex flex-col gap-2 font-semibold text-3xl">
          {pages.map((page) => (
            <li key={page}>
              <button
                type="button"
                onClick={() => menu.current?.close()}
                className="wrap-break-word rounded-md px-2 py-1 text-start hover:text-primary focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {page}
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
