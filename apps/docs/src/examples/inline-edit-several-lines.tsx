import { InlineEdit, InlineEditActions, InlineEditInput, InlineEditPreview } from "glowyx-ui";

const description = `Dig out the old roots first.
The bench comes in the second week of March, and the bees need the south wall.`;

export default function InlineEditSeveralLines() {
  return (
    <div className="w-full max-w-sm">
      <h3 className="mb-1 font-medium text-sm">Description</h3>
      <InlineEdit
        label="description"
        defaultValue={description}
        multiline
        placeholder="Say what has to be done"
      >
        <InlineEditPreview />
        <InlineEditInput />
        <InlineEditActions />
      </InlineEdit>
    </div>
  );
}
