import { Container, FigureCredit } from "glowyx-ui";
import { Picture } from "./picture";

/** The picture of an article, from one edge of the window to the other. Its water is the water of the page. */
export function Band({
  name,
  alt,
  caption,
  credit,
}: {
  name: string;
  alt: string;
  caption?: string | undefined;
  credit?: string | undefined;
}) {
  return (
    <figure className="m-0">
      <div className="h-[clamp(15rem,34vw,31rem)] overflow-clip bg-muted print:h-64">
        <Picture name={name} alt={alt} isFirst />
      </div>
      {(caption || credit) && (
        <Container render={<figcaption />} className="pt-2 text-muted-foreground text-sm">
          {caption}
          {credit && <FigureCredit>{credit}</FigureCredit>}
        </Container>
      )}
    </figure>
  );
}
