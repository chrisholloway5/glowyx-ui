import { InlineEdit, InlineEditInput, InlineEditPreview } from "glowyx-ui";

export default function InlineEditHeading() {
  return (
    <div className="w-full max-w-md">
      <InlineEdit
        label="title"
        defaultValue="A bench by the pond, and room for bees"
        size="inherit"
        className="font-semibold text-2xl tracking-tight"
      >
        <InlineEditPreview render={<h2 />} />
        <InlineEditInput maxLength={80} />
      </InlineEdit>
      <p className="mt-2 text-muted-foreground text-sm">
        Two people are working on this plan. Any of them can change its title.
      </p>
    </div>
  );
}
