import {
  FloatingCard,
  FloatingCardClose,
  FloatingCardDescription,
  FloatingCardMedia,
  FloatingCardTitle,
  ImagePlaceholder,
  Link,
} from "glowyx-ui";

export default function FloatingCardInline() {
  return (
    <div className="relative min-h-64 w-full max-w-2xl rounded-lg border border-border bg-background">
      <FloatingCard strategy="absolute" position="bottom-start" layout="inline" defaultOpen>
        <FloatingCardMedia>
          <ImagePlaceholder tone="brand" kind="video" size="sm" />
        </FloatingCardMedia>
        <FloatingCardTitle>Live on Thursday at 16:00</FloatingCardTitle>
        <FloatingCardDescription>
          Closing the books in one day. <Link href="#webinar">Save a seat</Link>
        </FloatingCardDescription>
        <FloatingCardClose />
      </FloatingCard>
    </div>
  );
}
