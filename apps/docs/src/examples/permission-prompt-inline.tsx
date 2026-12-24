import { PermissionPrompt } from "glowyx-ui";

export default function PermissionPromptInline() {
  return (
    <div className="w-full max-w-2xl divide-y divide-border rounded-xl border border-border bg-card text-card-foreground">
      <div className="p-4 text-sm">
        <p className="font-medium">Email</p>
        <p className="text-muted-foreground">A summary every Monday</p>
      </div>
      <PermissionPrompt
        variant="inline"
        size="sm"
        permission="notifications"
        title="On this device"
        description="A message when somebody answers you"
        state="prompt"
        className="p-4"
      />
    </div>
  );
}
