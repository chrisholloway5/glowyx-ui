import { GridLoader } from "glowyx-ui";

export default function GridLoaderFiner() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-10">
      <GridLoader columns={4} pattern="snake" size="lg" />
      <GridLoader columns={5} pattern="spiral" size="lg" className="text-primary" decorative />
      <GridLoader columns={5} pattern="center" shape="dot" size="lg" decorative />
      <GridLoader pattern="shuffle" shape="dot" size="lg" className="text-primary" decorative />
    </div>
  );
}
