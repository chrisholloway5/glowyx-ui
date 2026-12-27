import { FontPairingPicker, systemFonts } from "glowyx-ui";

// Pairs of fonts that devices have, so that nothing is loaded here. For those of this library take
// `fontPairings` and `fontList`, and say with `source` where their files are.
const pairings = [
  {
    id: "letter",
    title: "Letter",
    heading: "system-old-style",
    body: "system-humanist",
    mono: "system-code",
    suits: "notes and invitations",
  },
  {
    id: "paper",
    title: "Morning Paper",
    heading: "system-bookish",
    body: "system-bookish",
    mono: "system-code",
    suits: "news and long texts",
  },
  {
    id: "fashion",
    title: "Shop Window",
    heading: "system-high-contrast",
    body: "system-neutral",
    mono: "system-code",
    suits: "shops and magazines",
  },
  {
    id: "tool",
    title: "Tool",
    heading: "system-interface",
    body: "system-interface",
    mono: "system-code",
    suits: "apps and settings",
  },
  {
    id: "workshop",
    title: "Workshop",
    heading: "system-slab",
    body: "system-neutral",
    mono: "system-typewriter",
    suits: "crafts and hardware",
  },
  {
    id: "poster",
    title: "Poster",
    heading: "system-narrow",
    body: "system-geometric",
    mono: "system-code",
    suits: "events and sport",
  },
];

export default function FontPairingPickerChoose() {
  return (
    <FontPairingPicker
      aria-label="Fonts of your site"
      name="fonts"
      defaultValue="letter"
      pairings={pairings}
      fonts={Object.values(systemFonts)}
      columns={3}
      className="w-full max-w-4xl"
    />
  );
}
