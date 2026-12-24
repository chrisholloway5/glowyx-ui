import { Link } from "glowyx-ui";

export default function LinkInASentence() {
  return (
    <p className="max-w-prose">
      You can cancel at any time before the first of the month. The{" "}
      <Link href="#terms">terms of the subscription</Link> say how, and our{" "}
      <Link href="#privacy">privacy notice</Link> what we keep afterwards.
    </p>
  );
}
