import { DoubleEntryWarning, Input } from "glowyx-ui";
import { useState } from "react";

const long = "Pneumonoultramicroscopicsilicovolcanoconiosis";

export function Typing() {
  const [text, setText] = useState("");
  return (
    <form>
      <Input aria-label="Name" value={text} onValueChange={setText} />
      <DoubleEntryWarning
        watch={text}
        delay={50}
        find={async () => [{ id: "1", title: long, href: "#x", alike: [long] }]}
      />
    </form>
  );
}
