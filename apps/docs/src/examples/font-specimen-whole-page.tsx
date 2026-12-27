import { FontSpecimen, systemFonts } from "glowyx-ui";

export default function FontSpecimenWholePage() {
  // Fonts that devices have. For one of Font List, say with `source` where its files are.
  return <FontSpecimen font={systemFonts.bookish} headingLevel={3} className="w-full max-w-4xl" />;
}
