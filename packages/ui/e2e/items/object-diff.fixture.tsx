import { ObjectDiff } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Diffs() {
  const long = "x".repeat(150);
  return (
    <div style={{ padding: 16 }}>
      <ObjectDiff
        view="tree"
        before={{ delivery: { address: { town: "Lisbon", [long]: long } }, token: "a", total: 4 }}
        after={{ delivery: { address: { town: "Porto", [long]: "y" } }, token: "b", total: 4 }}
        hidden={(path) => path.at(-1) === "token"}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Diffs />);
