import { Aurora } from "glowyx-ui";

export default function AuroraHero() {
  return (
    <div className="relative isolate flex min-h-72 w-full items-center justify-center overflow-hidden rounded-lg px-6 text-center">
      <Aurora />
      <p className="max-w-md font-extrabold font-stretch-expanded text-3xl tracking-tight">
        Light that moves only while you can see it
      </p>
    </div>
  );
}
