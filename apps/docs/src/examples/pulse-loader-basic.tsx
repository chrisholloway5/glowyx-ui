import { PulseLoader } from "glowyx-ui";

const variants = ["ripple", "breathe", "orbit", "radar"] as const;

export default function PulseLoaderBasic() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-12 gap-y-6 text-sm">
      {variants.map((variant) => (
        <li key={variant} className="flex flex-col items-center gap-3">
          <PulseLoader variant={variant} size="xl" decorative />
          <code>{variant}</code>
        </li>
      ))}
    </ul>
  );
}
