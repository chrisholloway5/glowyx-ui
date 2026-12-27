import { describe, it } from "vitest";

describe("ChartBrush", () => {
  it.todo("shows two named sliders that say the name of their row");
  it.todo("moves an end by arrows, Page keys, Home and End");
  it.todo("never lets the ends cross");
  it.todo("does nothing for the first 3 px of a press");
  it.todo("moves both ends with the body, centres on a press beside, draws over a full overview");
  it.todo("asks once a frame while dragging");
  it.todo("follows new rows at the latest edge and holds a stretch in the middle");
  it.todo("keeps the focus when the data goes away");
  it.todo("drives two charts from one brush");
  it.todo("sets the range of the chart around it");
  it.todo("commits once after a drag and after each key");
  it.todo("presets count rows back, and days on a time scale");
  it.todo("presets cut days by the zone's clock");
  it.todo("keeps the draw of the preview while the range moves");
  it.todo("writes counts in the reader's digits after loading");
});
