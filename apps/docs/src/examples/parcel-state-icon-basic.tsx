import { ParcelStateIcon } from "glowyx-ui";

const states = [
  ["waiting", "Waiting to be packed"],
  ["packed", "Packed"],
  ["moving", "On its way"],
  ["at-door", "At the door"],
  ["delivered", "Delivered"],
  ["returned", "On its way back"],
  ["problem", "Held up"],
] as const;

export default function ParcelStateIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(([state, words]) => (
        <li key={state} className="flex items-center gap-2">
          <ParcelStateIcon state={state} />
          {words}
        </li>
      ))}
    </ul>
  );
}
