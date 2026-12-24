import { TaskStatusIcon } from "glowyx-ui";

const states = [
  ["idle", "Waiting"],
  ["pending", "Running"],
  ["success", "Done"],
  ["warning", "Done, with warnings"],
  ["error", "Failed"],
  ["cancelled", "Cancelled"],
] as const;

export default function TaskStatusIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {states.map(([state, word]) => (
        <li key={state} className="flex items-center gap-2">
          <TaskStatusIcon state={state} />
          {word}
        </li>
      ))}
    </ul>
  );
}
