import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type GalleryPicture,
  type labels,
  more as ourMore,
  words as ourWords,
  text,
} from "./bento-gallery-data";
import { BentoGalleryGrid } from "./bento-gallery-grid";

export interface BentoGalleryProps extends Omit<SectionProps, "title" | "children"> {
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** The page with all of them. */
  more?: { label: string; href: string } | null;
  pictures?: readonly GalleryPicture[];
  /** The tile in your colour, among the pictures. */
  words?: typeof ourWords | null;
  labels?: Partial<typeof labels>;
}

/** Pictures in tiles of four sizes, with their captions on them. Each one opens larger. */
export function BentoGallery({
  eyebrow,
  title = text.title,
  description = text.description,
  more = ourMore,
  pictures,
  words = ourWords,
  labels,
  ...props
}: BentoGalleryProps) {
  return (
    <Section {...props}>
      <SectionHeader layout="split">
        {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
        {more && (
          <SectionActions>
            <a href={more.href} className={buttonVariants({ variant: "outline" })}>
              {more.label}
            </a>
          </SectionActions>
        )}
      </SectionHeader>
      <BentoGalleryGrid pictures={pictures} words={words} labels={labels} />
    </Section>
  );
}
