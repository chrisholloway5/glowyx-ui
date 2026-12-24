import { BlurText } from "glowyx-ui";

export default function BlurTextAllAtOnce() {
  return (
    <blockquote className="max-w-lg text-center text-[1.75rem] leading-snug">
      <BlurText stagger={0} duration={1.2}>
        Good light is the kind you only notice when it goes out.
      </BlurText>
    </blockquote>
  );
}
