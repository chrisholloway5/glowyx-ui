import { TraceChart } from "glowyx-ui";

const spans = [
  { id: "page", name: "Product page", start: 0, end: 640 },
  { id: "product", parentId: "page", name: "Read product", start: 10, end: 90 },
  { id: "stock", parentId: "page", name: "Read stock", start: 95, end: 210 },
  { id: "reviews", parentId: "page", name: "Read reviews", start: 95, end: 380 },
  { id: "ratings", parentId: "reviews", name: "Count the stars", start: 110, end: 365 },
  { id: "similar", parentId: "page", name: "Find similar products", start: 95, end: 300 },
  { id: "render", parentId: "page", name: "Render", start: 385, end: 625 },
  { id: "images", parentId: "render", name: "Size images", start: 392, end: 588 },
  { id: "markup", parentId: "render", name: "Write markup", start: 392, end: 440 },
];

export default function TraceChartCritical() {
  return <TraceChart critical spans={spans} label="A product page" className="w-full max-w-3xl" />;
}
