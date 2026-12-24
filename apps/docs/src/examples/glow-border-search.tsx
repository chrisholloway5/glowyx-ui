import { GlowBorder, SearchField } from "glowyx-ui";

export default function GlowBorderSearch() {
  return (
    <div className="relative w-full max-w-md rounded-md">
      <SearchField aria-label="Search the handbook" placeholder="e.g. holidays" />
      <GlowBorder showOn="focus" halo={0.6} />
    </div>
  );
}
