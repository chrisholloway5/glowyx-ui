import {
  Badge,
  ImageCompare,
  ImageCompareAfter,
  ImageCompareBefore,
  Link,
  Progress,
} from "glowyx-ui";

/** Not a picture: the page itself, once in each mode. */
function Plan({ mode }: { mode: "light" | "dark" }) {
  return (
    <div className={`${mode} flex h-full flex-col gap-4 bg-background p-6 pb-14 text-foreground`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-lg">Storage</h3>
        <Badge variant="secondary">Team plan</Badge>
      </div>
      <p className="font-semibold text-3xl tabular-nums">
        64 <span className="font-normal text-base text-muted-foreground">of 100 GB</span>
      </p>
      <Progress value={64} aria-label="Storage in use" />
      <p className="text-muted-foreground text-sm">
        Photos take most of it. <Link href="#storage">See what is stored</Link>
      </p>
    </div>
  );
}

export default function ImageCompareLiveContent() {
  return (
    <ImageCompare
      beforeLabel="Light"
      afterLabel="Dark"
      label="Compare light and dark mode"
      className="max-w-md border border-border"
    >
      <ImageCompareBefore>
        <Plan mode="light" />
      </ImageCompareBefore>
      <ImageCompareAfter>
        <Plan mode="dark" />
      </ImageCompareAfter>
    </ImageCompare>
  );
}
