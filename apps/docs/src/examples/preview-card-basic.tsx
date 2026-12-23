import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from "glowyx-ui";

export default function PreviewCardBasic() {
  return (
    <p>
      Glowyx UI is built on{" "}
      <PreviewCard>
        <PreviewCardTrigger href="https://base-ui.com">Base UI</PreviewCardTrigger>
        <PreviewCardContent>
          <p className="font-medium text-sm">Base UI</p>
          <p className="text-muted-foreground text-sm">
            Unstyled, accessible components for building React apps.
          </p>
        </PreviewCardContent>
      </PreviewCard>
      .
    </p>
  );
}
