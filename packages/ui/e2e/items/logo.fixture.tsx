import { createRoot } from "react-dom/client";
import { Logo } from "../../src/components/ui/logo.js";

const file = (color: string, size = "width='100' height='25'") =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' ${size} viewBox='0 0 100 25'><rect width='100' height='25' fill='${color}'/></svg>`,
  )}`;

const Svg = ({ id, color }: { id: string; color: string }) => (
  <svg viewBox="0 0 80 20" aria-hidden="true" data-testid={id}>
    <rect width="80" height="20" fill={color} />
    <path d="M2 10h20" stroke="red" fill="none" />
  </svg>
);

const pair = (name: string) => ({
  full: <Svg id={`${name}-light`} color="navy" />,
  fullDark: <Svg id={`${name}-dark`} color="skyblue" />,
});

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div style={{ padding: 20 }}>
      <Logo label="Page" {...pair("page")} data-testid="page" />
      <div className="dark">
        <Logo label="Inside" {...pair("in-dark")} />
        <div className="light">
          <Logo label="Deeper" {...pair("in-light")} />
        </div>
      </div>
      <Logo label="Set" {...pair("set")} ground="dark" />
      <div style={{ color: "rgb(1, 2, 3)" }}>
        <Logo label="Ink" {...pair("ink")} ink="current" />
      </div>
      <Logo label="Files" full={file("navy")} fullDark={file("skyblue")} data-testid="files" />
      <Logo label="Only a view box" full={file("navy", "")} size={40} data-testid="box" />
      <Logo label="Tolverby" full="data:image/svg+xml,broken" data-testid="broken" />
      <div style={{ width: 60 }}>
        <Logo label="Narrow" {...pair("narrow")} size="lg" className="m-0" data-testid="narrow" />
      </div>
    </div>,
  );
}
