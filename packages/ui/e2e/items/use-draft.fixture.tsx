import { useDraft } from "glowyx-ui";
import { useState } from "react";

export function Form() {
  const [values, setValues] = useState({ text: "" });
  const { found, restore, clear } = useDraft({ key: "e2e", values });
  return (
    <>
      <input
        aria-label="Text"
        value={values.text}
        onChange={(event) => setValues({ text: event.target.value })}
      />
      <output>{found ? `Found ${found.values.text}` : "Nothing found"}</output>
      <button type="button" onClick={() => setValues(restore())}>
        Continue
      </button>
      <button type="button" onClick={clear}>
        Send
      </button>
    </>
  );
}
