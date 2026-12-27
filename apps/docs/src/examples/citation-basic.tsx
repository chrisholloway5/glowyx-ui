import { Citation, type CitationSource } from "glowyx-ui";

const sources: CitationSource[] = [
  {
    title: "Lemon trees in winter",
    href: "https://garden.example/lemon",
    quote: "Keep the tree in a bright room between 5 and 12 °C. A living room is too warm for it.",
    date: "2026-03-09",
  },
  {
    title: "How often to water a tree in a pot",
    href: "https://pots.example/water",
    quote: "In winter every three weeks is enough. Put a finger into the soil first.",
  },
];

export default function CitationBasic() {
  return (
    <p className="max-w-md leading-relaxed">
      A lemon tree wants a cool and bright room in winter, between 5 and 12 °C.
      <Citation index={1} source={sources[0]} /> Water it every three weeks,
      <Citation index={2} source={sources[1]} /> and only when the soil is dry. It may lose some of
      its leaves until March.
      <Citation support="none" />
    </p>
  );
}
