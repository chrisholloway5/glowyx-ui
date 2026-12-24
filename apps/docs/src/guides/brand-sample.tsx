import { Badge, Button, Card, CardContent, Progress, Switch } from "glowyx-ui";
import { readSnippet } from "../content/recipes.ts";

/** The lines of brand.css, for what is inside the sample alone. The site's Wireframe button still wins. */
export const sampleCss = readSnippet("brand.css")
  .replace(":root {", "html:not(.wireframe) .brand-sample {")
  .replace(".dark {", "html.dark:not(.wireframe) .brand-sample {");

function Pieces({ of }: { of: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-3">
          <Button>Save</Button>
          <Button variant="outline">Cancel</Button>
        </div>
        <div className="flex items-center gap-4">
          <Switch defaultChecked aria-label={`Example switch, ${of}`} />
          <Badge>New</Badge>
        </div>
        <Progress value={64} aria-label={`Example progress, ${of}`} />
      </CardContent>
    </Card>
  );
}

/** The same pieces in the theme of the page, and with the lines that stand below them. */
export function BrandSample() {
  return (
    <div className="grid gap-6 rounded-lg border border-border p-4 sm:grid-cols-2 sm:p-6">
      <style href="brand-sample" precedence="medium">
        {sampleCss}
      </style>
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">Before</p>
        <Pieces of="before" />
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">With these lines</p>
        <div className="brand-sample">
          <Pieces of="with these lines" />
        </div>
      </div>
    </div>
  );
}
