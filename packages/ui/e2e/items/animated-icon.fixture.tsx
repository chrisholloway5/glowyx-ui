import {
  AnimatedIcon,
  Button,
  type IconPart,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";
import { nudge, swing } from "../../src/lib/icon-parts.js";

const slow = 600;
const arrow: IconPart[] = [
  { shape: "path", attrs: { d: "M4 12h16M14 6l6 6-6 6" }, motion: nudge(2, 0, slow) },
  // Turned by its own attribute, and swung around the top of the icon besides.
  {
    shape: "rect",
    attrs: { x: 8, y: 8, width: 8, height: 8, transform: "rotate(45 12 12)" },
    motion: swing(20, slow, [12, 3]),
  },
];

function App() {
  return (
    <div style={{ padding: 40 }}>
      <Button data-testid="button">
        <AnimatedIcon parts={arrow} />
        Go on
      </Button>
      <Button>
        <AnimatedIcon parts={arrow} size="lg" data-testid="large" />
        Large
      </Button>
      <AnimatedIcon parts={arrow} size={96} mirror data-testid="mirrored" />
      <AnimatedIcon parts={arrow} size={96} data-testid="plain" />
      <Menu>
        <MenuTrigger render={<Button />}>Menu</MenuTrigger>
        <MenuContent>
          <MenuItem>
            <AnimatedIcon parts={arrow} />
            First
          </MenuItem>
          <MenuItem>
            <AnimatedIcon parts={arrow} data-testid="second" />
            Second
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
