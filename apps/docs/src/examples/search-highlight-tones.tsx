import { Mark } from "glowyx-ui";

export default function SearchHighlightTones() {
  return (
    <div className="grid max-w-prose gap-3">
      <p>
        The flat is free <Mark>from the 1st of March</Mark>, and the rent includes heating.
      </p>
      <p>
        You wrote <Mark tone="error">recieve</Mark>, and probably meant{" "}
        <Mark tone="success">receive</Mark>.
      </p>
      <p>
        Bring <Mark variant="underline">your passport</Mark> and{" "}
        <Mark variant="bold" tone="brand">
          two photographs
        </Mark>
        .
      </p>
    </div>
  );
}
