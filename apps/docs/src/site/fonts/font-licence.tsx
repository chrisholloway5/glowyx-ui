import type { FontItem } from "../../content/item.ts";
import { withBasePath } from "../base-path";
import { P, TextLink } from "../prose";
import type { Family } from "./order";

export const licences: Record<FontItem["font"]["licence"], string> = {
  "OFL-1.1": "SIL Open Font License 1.1",
  "Apache-2.0": "Apache License 2.0",
  "UFL-1.0": "Ubuntu Font Licence 1.0",
};

/** The notice that a font's licence asks to be kept, whole, and its text. */
export function FontLicence({ item, ours }: { item: Family; ours: boolean }) {
  const { id, font, about } = item;
  return (
    <div className="flex flex-col gap-3">
      <P>
        {font.family} is under the{" "}
        <TextLink href={about.licenceText}>{licences[font.licence]}</TextLink>: free to use, also in
        what you sell, and to serve from your own site. Keep this notice with its files:
      </P>
      <blockquote className="wrap-anywhere border-border border-s-2 ps-4 text-sm leading-6">
        {about.copyright}
      </blockquote>
      <P>
        {about.reservedName
          ? "Its name is reserved: a version that you have changed needs another one. "
          : null}
        See it at <TextLink href={font.source}>its source</TextLink>
        {ours ? (
          <>
            , or read{" "}
            <a
              href={withBasePath(`/fonts/${id}/licence.txt`)}
              className="rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              the licence that comes with its files
            </a>
          </>
        ) : null}
        .
      </P>
    </div>
  );
}
