import { Container } from "glowyx-ui";
import type { ReactNode } from "react";

/** The top of a page that is made of no part of Glowyx UI: its title on the line, and a sentence below. */
export function PageHead({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="afloat pt-12 md:pt-16">
      <Container>
        <h1 className="text-balance tracking-tight">{title}</h1>
        {children && (
          <div className="max-w-prose text-pretty text-lg/7 text-muted-foreground">{children}</div>
        )}
      </Container>
    </header>
  );
}
