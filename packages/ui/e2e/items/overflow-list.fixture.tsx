import { Badge, Button, OverflowList } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const names = Array.from({ length: 14 }, (_, i) => "tree ".repeat((i % 3) + 1).trim() + (i + 1));

function Scene() {
  return (
    <div data-testid="box" style={{ width: 900 }}>
      <OverflowList items={names} data-testid="one">
        {(name) => <Badge>{name}</Badge>}
      </OverflowList>
      <OverflowList items={names} data-testid="two" maxRows={2}>
        {(name) => <Badge>{name}</Badge>}
      </OverflowList>
      <OverflowList items={names} data-testid="middle" maxRows={2} from="middle">
        {(name) => <Badge>{name}</Badge>}
      </OverflowList>
      <OverflowList
        items={["A name that is much longer than the row", "Another one"]}
        data-testid="long"
        more={(hidden) => <Button size="sm">{hidden.length} more</Button>}
      >
        {(name) => <Button size="sm">{name}</Button>}
      </OverflowList>
      <OverflowList
        items={["A name that is much longer than the row", "x", "y"]}
        data-testid="short"
        more={(hidden) => <Button size="sm">{hidden.length} more</Button>}
      >
        {(name) => <Badge>{name}</Badge>}
      </OverflowList>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
