import { FontWeights, systemFonts } from "glowyx-ui";

export default function FontSpecimenWeights() {
  return (
    <FontWeights
      font={systemFonts.interface}
      text="Doors open at half past six"
      italic
      className="w-full max-w-2xl"
    />
  );
}
