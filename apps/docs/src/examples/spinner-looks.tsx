import { Spinner } from "glowyx-ui";

const looks = ["arc", "track", "double", "spokes", "comet"] as const;

export default function SpinnerLooks() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-10 gap-y-6 text-sm">
      {looks.map((look) => (
        <li key={look} className="flex flex-col items-center gap-4">
          <Spinner variant={look} size="lg" className="text-primary" label={`Loading, ${look}`} />
          {look}
        </li>
      ))}
    </ul>
  );
}
