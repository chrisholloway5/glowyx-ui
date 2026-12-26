import { FontGlyphs, FontSpecimen, FontTester, FontWaterfall, type WebFont } from "glowyx-ui";

const font: WebFont = {
  family: "Harbour Sans",
  class: "sans",
  scripts: ["Latin"],
  variable: true,
  weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
  axes: [{ tag: "wght", min: 100, max: 900 }],
};
const source = () => "/fonts/harbour.woff2";

export function Whole() {
  return <FontSpecimen font={font} source={source} style={{ padding: 16 }} />;
}

export function Letters() {
  return <FontGlyphs font={font} source={source} sets={["letters", "漢字"]} />;
}

export function Sizes() {
  return <FontWaterfall font={font} source={source} />;
}

export function Tester() {
  return <FontTester font={font} source={source} multiline defaultValue="Open" />;
}
