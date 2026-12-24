import { Spinner } from "glowyx-ui";

export default function SpinnerOnColour() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <p
        role="status"
        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-primary-foreground text-sm"
      >
        <Spinner variant="track" decorative />
        Sending your order
      </p>
      <div className="relative grid h-32 w-52 place-items-center overflow-hidden rounded-lg forced-color-adjust-none">
        <svg
          aria-hidden="true"
          viewBox="0 0 208 128"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full"
        >
          <rect width="208" height="128" fill="oklch(0.42 0.09 250)" />
          <circle cx="150" cy="38" r="16" fill="oklch(0.86 0.1 85)" />
          <path d="M0 96 52 52l40 34 34-24 82 50v16H0z" fill="oklch(0.3 0.06 250)" />
        </svg>
        <Spinner variant="track" size="lg" label="Loading the picture" className="text-white" />
      </div>
    </div>
  );
}
