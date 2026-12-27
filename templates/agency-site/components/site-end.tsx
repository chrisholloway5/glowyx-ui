import { SiteFooterWordmark } from "@/components/site-footer-wordmark/site-footer-wordmark";
import { isSample } from "@/content/office";
import { pages } from "@/content/site";
import { words } from "@/content/words";
import { text } from "./site-footer-wordmark/site-footer-wordmark-data";

const [before, between, after] = words.cameDown;

/** The foot of every page. It says how far one has come down, which the steps on the page count by themselves. */
export function SiteEnd() {
  return (
    <SiteFooterWordmark
      tone="inverse"
      className="on-ink [--glowyx-depth-lift:0%] [--glowyx-depth-step:0%]"
      home={pages.home.href}
      reveals={false}
      title={
        <>
          {text.title}
          <span className="mt-8 block font-normal text-base/6 text-muted-foreground tracking-normal print:hidden">
            {before}
            <span className="came-down text-foreground tabular-nums" />
            {between}
            <span className="came-down-cm text-foreground tabular-nums" />
            {after}
            {/* Not on a phone, where everything is drawn a little smaller, and not where a project's own stair is. */}
            <span className="one-to-one"> {words.oneToOne}</span>
          </span>
        </>
      }
      rights={
        <>
          {text.rights}
          {isSample && <span className="block max-w-[60ch]">{words.sample}</span>}
        </>
      }
    />
  );
}
