import { DescriptionList, GeneratedLabel, GeneratedLabelContent } from "glowyx-ui";

export default function GeneratedLabelDetails() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <p className="text-sm leading-relaxed">
        Take one tablet with a glass of water in the morning, at least half an hour before
        breakfast. If you forget one, leave it out and go on the next day.
      </p>
      <GeneratedLabel
        variant="sentence"
        size="sm"
        state="reviewed"
        reviewedBy="Dr Lena Brandt"
        reviewedAt="2026-12-12T09:30:00Z"
      >
        <GeneratedLabelContent label="How this text was made">
          <DescriptionList
            size="sm"
            aria-label="How this text was made"
            items={[
              { term: "Written by", value: "Meadow 3, a language model" },
              { term: "Made from", value: "The leaflet of June 2026" },
              { term: "Certainty", value: "High for the dose, medium for the rest" },
              { term: "Checked by", value: "Dr Lena Brandt, pharmacist" },
            ]}
          />
        </GeneratedLabelContent>
      </GeneratedLabel>
    </div>
  );
}
