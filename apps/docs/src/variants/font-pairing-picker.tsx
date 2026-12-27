import { FontPairingPreview, systemFonts } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type fontPairingPicker from "../content/items/font-pairing-picker.ts";

const fonts = Object.values(systemFonts);
const pairing = {
  id: "letter",
  title: "Letter",
  heading: "system-old-style",
  body: "system-humanist",
  mono: "system-code",
  suits: "notes and invitations",
};

export default function FontPairingPickerVariant({
  size,
  sample,
}: CombinationOf<typeof fontPairingPicker>) {
  return (
    <FontPairingPreview
      pairing={pairing}
      fonts={fonts}
      size={size}
      sample={sample}
      className="w-72 max-w-full"
    />
  );
}
