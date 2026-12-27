import { AnchorHeading, Text } from "glowyx-ui";

export default function HeadingAnchorInTheMargin() {
  return (
    <article className="grid w-full max-w-lg gap-2 md:ps-8">
      <AnchorHeading level={2} mark="link" markSide="start">
        Borrow a canoe
      </AnchorHeading>
      <Text>Members borrow one for a day. Bring it back dry, and hang up the vests.</Text>
      <AnchorHeading level={3} mark="link" markSide="start" className="mt-4">
        When the river is high
      </AnchorHeading>
      <Text>Above two metres the boathouse stays closed.</Text>
    </article>
  );
}
