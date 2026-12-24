import { TagsInput } from "glowyx-ui";
import { useState } from "react";

/** So narrow that a second tag needs a second row, with a button right below. */
export function Narrow() {
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ width: 220 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll("grain").join(", "));
      }}
    >
      <TagsInput aria-label="Grains" name="grain" required defaultValue={["whole rye flour"]} />
      <button type="submit" style={{ display: "block", height: 20 }}>
        Send
      </button>
      <output>{sent}</output>
    </form>
  );
}

export function Pasted() {
  return (
    <div style={{ width: 320, margin: 40 }}>
      <TagsInput
        aria-label="People"
        validate={(tag) => (tag.includes("@") ? null : "No address")}
        suggestions={["ann@example.com", "bob@example.com"]}
        showClear
      />
    </div>
  );
}

export function RightToLeft() {
  return (
    <div dir="rtl">
      <TagsInput aria-label="Grains" defaultValue={["rye", "spelt"]} />
    </div>
  );
}
