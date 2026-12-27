import { useNotification } from "glowyx-ui";
import { useState } from "react";

/** A message, and one that takes its place. The page says whether the system has taken it. */
export function Page() {
  const { notify, clear } = useNotification();
  const [said, setSaid] = useState("nothing yet");
  const tell = async (title: string, tag: string) =>
    setSaid(`${title}: ${await notify(title, { tag, body: "From the spec" })}`);
  return (
    <>
      <button type="button" onClick={() => tell("One", "job")}>
        One
      </button>
      <button type="button" onClick={() => tell("Two", "job")}>
        Two
      </button>
      <button type="button" onClick={() => tell("Three", "other")}>
        Three
      </button>
      <button type="button" onClick={() => clear("job")}>
        Clear
      </button>
      <output>{said}</output>
    </>
  );
}
