import { useItemList } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const names = useItemList(["Ada", "Kim"]);
  const [drawn] = useState(() => new WeakSet<Element>());
  return (
    <>
      <ul>
        {names.items.map(({ key, value }) => (
          <li key={key} ref={(row) => void (row && drawn.add(row))}>
            <input aria-label={value} />
            <button type="button" onClick={() => names.move(key, 0)}>
              First: {value}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => names.add("Ola", 0)}>
        Add
      </button>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
