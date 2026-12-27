import { MessageStateIcon } from "glowyx-ui";

const states = [
  ["sending", "Sending"],
  ["sent", "Sent"],
  ["delivered", "Delivered"],
  ["read", "Read"],
  ["failed", "Not sent"],
] as const;

export default function MessageStateIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(([state, word]) => (
        <li key={state} className="flex items-center gap-2">
          <MessageStateIcon state={state} />
          {word}
        </li>
      ))}
    </ul>
  );
}
