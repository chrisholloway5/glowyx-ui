import { DotsLoader } from "glowyx-ui";

const variants = ["fade", "bounce", "scale", "slide"] as const;

export default function DotsLoaderBasic() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-12 gap-y-6 text-sm">
      {variants.map((variant) => (
        <li key={variant} className="flex flex-col items-center gap-2">
          <DotsLoader variant={variant} size="lg" decorative />
          <code>{variant}</code>
        </li>
      ))}
    </ul>
  );
}
