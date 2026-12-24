import { SplitText } from "glowyx-ui";

export default function SplitTextHeadline() {
  return (
    <div className="flex max-w-xl flex-col gap-4 text-center">
      <h2 className="font-extrabold font-stretch-expanded text-4xl tracking-tight">
        <SplitText>Light that moves only while you can see it</SplitText>
      </h2>
      <p className="text-lg text-muted-foreground">
        <SplitText by="word" delay={0.35}>
          It arrives once, cools to ink, and then costs nothing.
        </SplitText>
      </p>
    </div>
  );
}
