import { AlertClose, AlertDescription, AlertTitle, DismissibleAlert } from "glowyx-ui";

export default function AlertActionsClosable() {
  return (
    <DismissibleAlert variant="success" className="w-full max-w-md">
      <AlertTitle>Your report is ready</AlertTitle>
      <AlertDescription>We also sent it to everyone who can see the project.</AlertDescription>
      <AlertClose />
    </DismissibleAlert>
  );
}
