import { TextHighlight } from "glowyx-ui";

export default function TextHighlightKeyPhrase() {
  return (
    <p className="max-w-prose text-lg leading-relaxed">
      You can change or cancel a booking{" "}
      <TextHighlight>free of charge until the evening before</TextHighlight>. After that we keep a
      third of the price, because the boat goes out with an empty seat.
    </p>
  );
}
