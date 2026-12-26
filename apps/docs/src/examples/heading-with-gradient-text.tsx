import { GradientText, Heading } from "glowyx-ui";

export default function HeadingWithGradientText() {
  return (
    <Heading size="display-md" className="max-w-md">
      Maps that work <GradientText>offline</GradientText>
    </Heading>
  );
}
