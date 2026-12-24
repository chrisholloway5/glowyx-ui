import { PermissionPrompt } from "glowyx-ui";

export default function PermissionPromptDenied() {
  return (
    <PermissionPrompt
      permission="geolocation"
      title="Shops near you"
      description="We use your location once, to sort the list."
      // Leave this out: the prompt finds out by itself. It is here to show the help.
      state="denied"
      className="max-w-md"
    />
  );
}
