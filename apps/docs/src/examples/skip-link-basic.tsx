import { SkipLink } from "glowyx-ui";

export default function SkipLinkBasic() {
  return (
    // contain-layout keeps the link in this small page. On a real one it needs nothing around it.
    <div className="contain-layout w-full max-w-xl overflow-hidden rounded-lg border border-border">
      <p className="bg-muted px-5 py-2 text-muted-foreground text-xs">
        Click here, then press Tab and Enter.
      </p>
      <SkipLink href="#guide">Skip to content</SkipLink>
      <nav
        aria-label="Garden guides"
        className="flex flex-wrap gap-x-5 gap-y-2 border-border border-y px-5 py-3 text-sm"
      >
        <a href="#vegetables">Vegetables</a>
        <a href="#herbs">Herbs</a>
        <a href="#fruit">Fruit</a>
        <a href="#tools">Tools</a>
      </nav>
      <div id="guide" className="grid gap-2 p-5 text-sm">
        <h3 className="font-semibold text-lg">Sowing tomatoes indoors</h3>
        <p>
          Start six weeks before the last frost. They need{" "}
          <a href="#light" className="underline underline-offset-4">
            a bright window
          </a>{" "}
          more than they need warmth.
        </p>
      </div>
    </div>
  );
}
