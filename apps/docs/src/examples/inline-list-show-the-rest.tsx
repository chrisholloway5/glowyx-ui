import { InlineList } from "glowyx-ui";

export default function InlineListShowTheRest() {
  return (
    <p className="max-w-md text-sm">
      Contains{" "}
      <InlineList
        max={3}
        more="button"
        items={["oats", "hazelnuts", "honey", "sunflower seeds", "dried apple", "cinnamon", "salt"]}
      />
      .
    </p>
  );
}
