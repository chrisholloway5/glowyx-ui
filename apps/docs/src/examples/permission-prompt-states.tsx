import { PermissionPrompt } from "glowyx-ui";
import { CheckIcon } from "lucide-react";

const states = [
  { state: "prompt", name: "Before the question" },
  { state: "asking", name: "While the browser asks" },
  { state: "granted", name: "After a yes" },
  { state: "denied", name: "After a no" },
  { state: "unsupported", name: "Where it can't work" },
] as const;

export default function PermissionPromptStates() {
  return (
    <div className="grid w-full gap-x-6 gap-y-8 lg:grid-cols-2">
      {states.map(({ state, name }) => (
        <div key={state} className="flex min-w-0 flex-col gap-2">
          <h3 className="text-muted-foreground text-sm">{name}</h3>
          <PermissionPrompt
            permission="microphone"
            title="Talk instead of typing"
            description="We listen only while you hold the button."
            state={state}
            obstacle="insecure"
          >
            <p className="flex items-center gap-2 text-sm">
              <CheckIcon aria-hidden="true" className="size-4 text-success" />
              Hold the button and talk
            </p>
          </PermissionPrompt>
        </div>
      ))}
    </div>
  );
}
