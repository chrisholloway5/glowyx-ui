import { FontWaterfall, systemFonts } from "glowyx-ui";

const { bookish, humanist } = systemFonts;

export default function FontSpecimenCompare() {
  return (
    <div className="grid w-full max-w-4xl gap-8 sm:grid-cols-2">
      {[bookish, humanist].map((font) => (
        <section key={font.id} className="min-w-0">
          <h3 className="mb-3 font-medium text-sm">{font.family}</h3>
          <FontWaterfall
            font={font}
            text="Raking light on the harbour wall"
            sizes={[14, 18, 24, 36]}
          />
        </section>
      ))}
    </div>
  );
}
