"use client";

import {
  type ComponentProps,
  type ComponentType,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { LoadFailed } from "../load-failed";
import type * as IconsFile from "./icon-finder";
import type * as FormFile from "./reorder-form";
import type * as ThemesFile from "./theme-picker";
import type * as WordsFile from "./your-words";

/** What on this page answers a visitor, each in a file of its own. */
interface Props {
  form: object;
  icons: ComponentProps<typeof IconsFile.IconFinder>;
  themes: ComponentProps<typeof ThemesFile.ThemePicker>;
  words: ComponentProps<typeof WordsFile.YourWords>;
}
type Parts = { [P in keyof Props]: ComponentType<Props[P]> };
export type Part = keyof Props;

const load: { [P in Part]: () => Promise<Parts[P]> } = {
  form: () => import("./reorder-form").then((file) => file.ReorderForm),
  icons: () => import("./icon-finder").then((file) => file.IconFinder),
  themes: () => import("./theme-picker").then((file) => file.ThemePicker),
  words: () => import("./your-words").then((file) => file.YourWords),
};

// The build draws the parts into the page's HTML. The browser's bundle leaves this branch out, so
// their code is in files that nothing on the page waits for.
const drawn: Parts | undefined =
  typeof window === "undefined"
    ? {
        form: (require("./reorder-form") as typeof FormFile).ReorderForm,
        icons: (require("./icon-finder") as typeof IconsFile).IconFinder,
        themes: (require("./theme-picker") as typeof ThemesFile).ThemePicker,
        words: (require("./your-words") as typeof WordsFile).YourWords,
      }
    : undefined;

/** What is said to be missing when its file can't be had. */
const names: Record<Part, string> = {
  form: "form",
  icons: "field",
  themes: "list",
  words: "field",
};

/** A part's props belong to its name, which TypeScript loses once the two are apart. */
type AnyPart = ComponentType<object>;

/** Which part, and its props. */
type LaterProps = { [P in Part]: { part: P; props: Props[P] } }[Part] & {
  /** For the box without a drawing, which waits for the live part: "empty:min-h-…". */
  className?: string;
};

const canFocus = "a[href], button, input:not([type=hidden]), [tabindex='0']";

/**
 * A part of the page as the build drew it, until it comes near the window. Then its script arrives and
 * the live one takes its place, so its components cost the first view nothing.
 */
export function Later({ part, props, className }: LaterProps) {
  const place = useRef<HTMLDivElement>(null);
  const [arrived, setArrived] = useState<{ Live: AnyPart }>();
  const [failed, setFailed] = useState(false);
  // Which control had the focus when the live part came, so that the same one has it afterwards.
  const focused = useRef(-1);

  useEffect(() => {
    const box = place.current;
    if (!box) return;
    let gone = false;
    const bring = () =>
      load[part]().then(
        (loaded) => {
          if (gone) return;
          focused.current = [...box.querySelectorAll(canFocus)].indexOf(
            document.activeElement as Element,
          );
          setArrived({ Live: loaded as AnyPart });
        },
        // The drawn part stays. Offline, scrolling back to it may bring the script. If the site was
        // deployed since, only a reload does: the line under it says so.
        () => setFailed(true),
      );
    const seen = new IntersectionObserver(([entry]) => entry?.isIntersecting && bring(), {
      rootMargin: "200px 0px",
    });
    // Arrived by a link inside the site: nothing is drawn, so don't wait.
    if (box.childElementCount === 0) bring();
    else seen.observe(box);
    return () => {
      gone = true;
      seen.disconnect();
    };
  }, [part]);

  useLayoutEffect(() => {
    if (!arrived || focused.current < 0) return;
    place.current?.querySelectorAll<HTMLElement>(canFocus)[focused.current]?.focus();
  }, [arrived]);

  if (arrived) {
    const { Live } = arrived;
    return (
      <div key="live" ref={place} data-live={part}>
        <Live {...props} />
      </div>
    );
  }
  const Drawn = drawn?.[part] as AnyPart | undefined;
  return (
    <>
      {Drawn ? (
        <div key="drawn" ref={place} data-not-alive="" className={className}>
          <Drawn {...props} />
        </div>
      ) : (
        <div
          key="drawn"
          ref={place}
          data-not-alive=""
          className={className}
          suppressHydrationWarning
          // React leaves the HTML inside alone.
          // biome-ignore lint/security/noDangerouslySetInnerHtml: empty on purpose
          dangerouslySetInnerHTML={{ __html: "" }}
        />
      )}
      {failed ? (
        <div className="mt-4">
          <LoadFailed what={names[part]} />
        </div>
      ) : null}
    </>
  );
}
