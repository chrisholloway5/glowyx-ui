import { BarsLoader } from "glowyx-ui";

const variants = ["wave", "center", "fade", "level"] as const;

export default function BarsLoaderBasic() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-12 gap-y-6 text-sm">
      {variants.map((variant) => (
        <li key={variant} className="flex flex-col items-center gap-2">
          <BarsLoader variant={variant} size="lg" decorative />
          <code>{variant}</code>
        </li>
      ))}
    </ul>
  );
}
