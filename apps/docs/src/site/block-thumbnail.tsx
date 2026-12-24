"use client";

import { useInView } from "glowyx-ui";
import { withBasePath } from "./base-path";
import { useWidth } from "./use-width";

const WIDTH = 1280;

/**
 * A block as it stands on a desktop, drawn small. It is there only near the window's edges or
 * between them: a page with hundreds of templates runs a handful at a time.
 */
export function BlockThumbnail({ id }: { id: string }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const near = useInView(box, { rootMargin: "300px 0px" });
  return (
    // A picture of the page that the link below leads to, so it says nothing of its own.
    <div
      ref={box}
      aria-hidden="true"
      inert
      className="mb-2 aspect-8/5 w-full overflow-hidden rounded-lg border border-border bg-muted"
    >
      {near && width ? (
        <iframe
          src={withBasePath(`/blocks/${id}/`)}
          title="Preview"
          tabIndex={-1}
          className="origin-top-left"
          style={{ width: WIDTH, height: WIDTH / 1.6, transform: `scale(${width / WIDTH})` }}
        />
      ) : null}
    </div>
  );
}
