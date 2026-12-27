import { useVariant } from "glowyx-ui";

/** Many versions, so that two tabs hardly choose the same by chance. */
const versions = Array.from({ length: 500 }, (_, at) => `version ${at}`);

export function Page() {
  return <output>{useVariant("spec", versions) ?? "not known"}</output>;
}
