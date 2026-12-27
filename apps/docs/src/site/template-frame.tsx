"use client";

import { buttonVariants, Toggle, ToggleGroup } from "glowyx-ui";
import { Maximize2, Moon, Sun } from "lucide-react";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { addressIn } from "../content/live-address.ts";
import { withBasePath } from "./base-path";
import { CopyInstall } from "./block-tools";
import { chipClass } from "./chosen";
import { useListQuery } from "./list-query";
import { originOf, useLiveTalk } from "./live-talk";
import { SizedFrame } from "./sized-frame";
import { type Mode, setTemplateMode, useTemplateMode } from "./template-mode";
import { useDark } from "./theme-toggle";

const NAMES = ["size"] as const;
const modes = [
  { mode: "light", title: "Light", Icon: Sun },
  { mode: "dark", title: "Dark", Icon: Moon },
] as const;

/** The path inside a live template: "/pricing" at "/templates/software-site/pricing/". */
export function pathInside(address: string, live: string): string | undefined {
  if (!address.startsWith(live)) return undefined;
  return `/${address.slice(live.length).replace(/\/$/, "")}`;
}

/**
 * Which page of the template the frame shows, also after somebody has followed a link in it. One at an address
 * of its own says so itself (live-talk.ts).
 */
function useShownPage(
  frame: RefObject<HTMLIFrameElement | null>,
  live: string,
  mode: Mode | undefined,
) {
  const [path, setPath] = useState<string | undefined>("/");
  const onPage = useCallback(
    (page: string | undefined) => setPath(page && pathInside(page, new URL(live).pathname)),
    [live],
  );
  const loaded = useLiveTalk(frame, live, mode, onPage);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  const watch = useCallback(
    (frame: HTMLIFrameElement) => {
      stop.current?.();
      if (originOf(live)) return loaded();
      const inside = frame.contentWindow as (Window & { navigation?: EventTarget }) | null;
      if (!inside) return;
      const look = () => {
        try {
          setPath(pathInside(inside.location.pathname, live));
        } catch {
          // Somebody else's page, which says nothing of itself.
          setPath(undefined);
        }
      };
      look();
      let navigation: EventTarget | undefined;
      try {
        navigation = inside.navigation;
      } catch {}
      navigation?.addEventListener("currententrychange", look);
      const often = navigation ? undefined : setInterval(look, 500);
      stop.current = () => {
        clearInterval(often);
        navigation?.removeEventListener("currententrychange", look);
      };
    },
    [live, loaded],
  );
  return [path, watch] as const;
}

/**
 * A whole template, live, in a window of a width you choose, by day or by night, on each of its pages. It is
 * the site itself, in a frame.
 */
export function TemplateFrame({
  href,
  label,
  command,
  pages,
  children,
}: {
  /** Where it stands alone. */
  href: string;
  label: string;
  /** Makes a project of it. Nothing while npm doesn't have its package. */
  command?: string | undefined;
  pages: readonly { path: string; query?: string | undefined; title: string }[];
  /** Its picture. */
  children?: ReactNode;
}) {
  const live = withBasePath(href);
  const frame = useRef<HTMLIFrameElement>(null);
  const [{ values }, change] = useListQuery(NAMES);
  const mode = useTemplateMode();
  const [path, watch] = useShownPage(frame, live, mode);
  const dark = useDark();
  const addressOf = (path: string) =>
    addressIn(live, { path, query: pages.find((page) => page.path === path)?.query });

  // It begins as the page around it, and goes along with it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `dark` is false until the page is awake, so the class is asked
  useLayoutEffect(() => {
    setTemplateMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, [dark]);

  return (
    <SizedFrame
      frame={frame}
      src={live}
      label={label}
      size={values.size}
      onSize={(size) => change({ values: { size } })}
      onThere={watch}
      tools={
        <>
          <ToggleGroup
            aria-label="Preview mode"
            size="sm"
            data-needs-script=""
            className="gap-1"
            value={mode ? [mode] : []}
            // Pressing the chosen one again sends no value, and changes nothing.
            onValueChange={([next]) => {
              const chosen = modes.find((each) => each.mode === next);
              if (chosen) setTemplateMode(chosen.mode);
            }}
          >
            {modes.map(({ mode, title, Icon }) => (
              <Toggle key={mode} value={mode} className={`px-2.5 ${chipClass}`}>
                <Icon aria-hidden="true" />
                {title}
              </Toggle>
            ))}
          </ToggleGroup>
          {command ? (
            <CopyInstall
              command={command}
              where="Run it where you keep your projects."
              section="Start with it"
            />
          ) : null}
          {/* No link of the router's: the template is a site of its own. */}
          <a
            href={addressOf(path ?? "/")}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Maximize2 aria-hidden="true" />
            Open the site
          </a>
        </>
      }
      under={
        <ToggleGroup
          aria-label="Page in the preview"
          size="sm"
          data-needs-script=""
          className="flex-wrap gap-1"
          value={path ? [path] : []}
          // `replace`, so that Back leaves this page and doesn't go through what was looked at in it.
          onValueChange={([next]) =>
            next && frame.current?.contentWindow?.location.replace(addressOf(next))
          }
        >
          {pages.map(({ path, title }) => (
            <Toggle
              key={path}
              value={path}
              // The title of a page may be wider than a phone.
              className={`h-auto min-h-8 max-w-full shrink whitespace-normal px-2.5 py-1 ${chipClass}`}
            >
              {title}
            </Toggle>
          ))}
        </ToggleGroup>
      }
    >
      {children}
    </SizedFrame>
  );
}
