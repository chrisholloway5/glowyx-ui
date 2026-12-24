import { TaskStatusIcon } from "glowyx-ui";

const states = ["success", "warning", "error", "cancelled"] as const;

export default function TaskStatusIconLooks() {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex items-center gap-3">
        <span className="w-24">Line</span>
        {states.map((state) => (
          <TaskStatusIcon key={state} state={state} />
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span className="w-24">Solid</span>
        {states.map((state) => (
          <TaskStatusIcon key={state} state={state} look="solid" />
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span className="w-24">Text colour</span>
        {states.map((state) => (
          <TaskStatusIcon key={state} state={state} look="solid" colored={false} />
        ))}
      </div>
    </div>
  );
}
