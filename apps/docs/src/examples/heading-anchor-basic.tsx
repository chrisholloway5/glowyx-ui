import { AnchorHeading, Text } from "glowyx-ui";

export default function HeadingAnchorBasic() {
  return (
    <article className="grid w-full max-w-lg gap-2">
      <AnchorHeading level={2}>Set up a print shop</AnchorHeading>
      <Text>Print a page of each kind before you open. It takes ten minutes.</Text>
      <AnchorHeading level={3} className="mt-4">
        Choose the paper
      </AnchorHeading>
      <Text>Matt paper for text, coated paper for photos. Keep both away from the window.</Text>
      <AnchorHeading level={3} className="mt-4">
        Clean the rollers every evening, or the next morning begins with stripes
      </AnchorHeading>
      <Text>A soft cloth and water will do.</Text>
    </article>
  );
}
