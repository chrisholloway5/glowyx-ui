import { Link, SamplePicture, ShineSweep } from "glowyx-ui";

export default function ShineSweepPicture() {
  return (
    <Link href="#lake" variant="quiet" tone="default" className="block w-full max-w-sm">
      <span className="relative block overflow-hidden rounded-lg">
        <SamplePicture scene="lake" className="aspect-3/2 w-full" label="" />
        <ShineSweep width={0.4} />
      </span>
      <span className="mt-3 block font-medium">Three days on the lake</span>
    </Link>
  );
}
