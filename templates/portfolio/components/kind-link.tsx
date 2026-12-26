import { Link } from "glowyx-ui";
import { type Kind, kinds } from "@/content/projects";
import { workOf } from "@/content/site";
import { inText } from "@/content/words";

/** A kind of work as a word in a sentence, which leads to the works of that kind. */
export function KindLink({ to }: { to: Kind }) {
  return (
    <Link
      href={workOf(to)}
      tone="default"
      className="decoration-[0.07em] decoration-primary underline-offset-[0.14em] hover:text-primary"
    >
      {inText(kinds[to])}
    </Link>
  );
}
