import { CHANGELOG } from "../content/changelog.ts";
import { npmVersion } from "../content/on-npm.ts";
import { TextLink } from "./prose";

/**
 * At the end of every page of the docs: the version they are about, which is the newest on npm. What
 * came after it says so on its own page. An older version has no copy of the site: its page in the
 * changelog leads to its tag on GitHub, with the code and the docs as they were.
 */
export function DocsVersion() {
  return (
    <p className="mt-8 max-w-3xl text-muted-foreground text-sm [[data-full-width]~&]:max-w-none">
      These docs are for version {npmVersion()}. Do you have an older one?{" "}
      <TextLink href={CHANGELOG}>The changelog</TextLink> leads to its docs.
    </p>
  );
}
