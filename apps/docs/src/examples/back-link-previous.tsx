import { BackLink, Heading } from "glowyx-ui";

export default function BackLinkPrevious() {
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-2">
      <BackLink href="/" to="previous">
        Back
      </BackLink>
      <Heading level={3}>What the colours mean</Heading>
      <p className="text-muted-foreground text-sm">
        A page of help is linked from everywhere. Back leads to where people were, and to the first
        page if they came from another site.
      </p>
    </div>
  );
}
