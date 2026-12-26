// All twelve at their boldest: animated-arrows.spec.ts looks where their lines go while they move.
import {
  AnimatedArrowDownIcon,
  AnimatedArrowLeftIcon,
  AnimatedArrowLeftRightIcon,
  AnimatedArrowRightIcon,
  AnimatedArrowUpDownIcon,
  AnimatedArrowUpIcon,
  AnimatedArrowUpRightIcon,
  AnimatedChevronDownIcon,
  AnimatedChevronRightIcon,
  AnimatedChevronsUpDownIcon,
  AnimatedCornerDownLeftIcon,
  AnimatedExternalLinkIcon,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const icons = {
  ArrowRight: AnimatedArrowRightIcon,
  ArrowLeft: AnimatedArrowLeftIcon,
  ArrowUp: AnimatedArrowUpIcon,
  ArrowDown: AnimatedArrowDownIcon,
  ArrowUpRight: AnimatedArrowUpRightIcon,
  ExternalLink: AnimatedExternalLinkIcon,
  CornerDownLeft: AnimatedCornerDownLeftIcon,
  ChevronRight: AnimatedChevronRightIcon,
  ChevronDown: AnimatedChevronDownIcon,
  ChevronsUpDown: AnimatedChevronsUpDownIcon,
  ArrowLeftRight: AnimatedArrowLeftRightIcon,
  ArrowUpDown: AnimatedArrowUpDownIcon,
};

function App() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20, padding: 20 }}>
      {Object.entries(icons).map(([name, Icon]) => (
        <Icon key={name} size={96} weight="bold" data-testid={name} />
      ))}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
