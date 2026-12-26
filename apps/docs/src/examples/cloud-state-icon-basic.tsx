import { CloudStateIcon } from "glowyx-ui";

const states = [
  ["saved", "Saved"],
  ["saving", "Saving"],
  ["offline", "No connection"],
  ["conflict", "Changed in two places"],
  ["error", "Not saved"],
] as const;

export default function CloudStateIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(([state, words]) => (
        <li key={state} className="flex items-center gap-2">
          <CloudStateIcon state={state} />
          {words}
        </li>
      ))}
    </ul>
  );
}
