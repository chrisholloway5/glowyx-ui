import { useOverflowItems } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const names = ["Reply", "Forward to somebody", "Archive", "Move", "Print it", "Delete"];

function Row() {
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({ count: names.length });
  return (
    <div data-testid="box" style={{ width: 600 }}>
      <div ref={ref} data-testid="row" style={{ display: "flex", gap: 7, padding: 5 }}>
        {names.map((name, index) => (
          <button key={name} ref={itemRef(index)} type="button" style={{ flexShrink: 0 }}>
            {name}
          </button>
        ))}
        {hidden.size > 0 && (
          <button ref={moreRef} type="button" style={{ flexShrink: 0 }}>
            {`${hidden.size} more`}
          </button>
        )}
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Row />);
