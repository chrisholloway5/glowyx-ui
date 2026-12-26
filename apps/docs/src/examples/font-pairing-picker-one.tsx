import { FontPairingPreview, systemFonts } from "glowyx-ui";

export default function FontPairingPickerOne() {
  return (
    <FontPairingPreview
      pairing={{
        id: "workshop",
        title: "Workshop",
        heading: "system-slab",
        body: "system-neutral",
        mono: "system-typewriter",
        suits: "crafts and hardware",
      }}
      fonts={Object.values(systemFonts)}
      sample={{
        title: "Order 1042 is on its way",
        text: "Two hinges and a brass latch left the workshop this morning. They fit through a letterbox.",
        code: "GB-1042-7731",
        action: "Follow it",
      }}
      className="w-full max-w-sm"
    />
  );
}
