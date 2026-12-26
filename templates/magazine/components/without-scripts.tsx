import { Container, Link } from "glowyx-ui";
import { paper } from "@/content/paper";
import { withoutScripts as words } from "@/content/words";

/** Stands in place of a form where no script runs: how else to reach the paper. */
export function WithoutScripts() {
  return (
    <Container className="hidden pt-8 pb-16 noscript:block">
      <p className="max-w-prose border-primary border-s-4 ps-4 text-lg/7">
        {words.before} <Link href={`mailto:${paper.email}`}>{paper.email}</Link> {words.after}
      </p>
    </Container>
  );
}
