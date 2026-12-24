import { NextLink, PreviousLink, PreviousNext } from "glowyx-ui";

export default function PreviousNextBasic() {
  return (
    <PreviousNext className="max-w-2xl">
      <PreviousLink href="#installation" title="Installation" />
      <NextLink href="#first-page" title="Your first page" />
    </PreviousNext>
  );
}
