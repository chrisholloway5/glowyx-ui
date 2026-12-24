import { NextLink, PreviousLink, PreviousNext } from "glowyx-ui";

/** Stands for a photo: `<img src="…" alt="" />`. */
function Picture({ className }: { className: string }) {
  return <span className={`size-full bg-linear-to-br ${className}`} />;
}

export default function PreviousNextPicture() {
  return (
    <PreviousNext label="More recipes" className="max-w-2xl">
      <PreviousLink
        href="#soup"
        title="Leek soup with brown butter"
        section="Winter"
        label="The one before"
        image={<Picture className="from-chart-1/30 to-chart-1/70" />}
      />
      <NextLink
        href="#tart"
        title="Plum tart, baked in a pan"
        section="Autumn"
        label="The one after"
        image={<Picture className="from-chart-3/30 to-chart-3/70" />}
      />
    </PreviousNext>
  );
}
