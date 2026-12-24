import {
  AlertActions,
  AlertClose,
  AlertDescription,
  AlertTitle,
  Button,
  DismissibleAlert,
} from "glowyx-ui";

export default function AlertActionsInline() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <DismissibleAlert variant="info" appearance="soft">
        <AlertTitle>Version 2.4 is ready</AlertTitle>
        <AlertActions placement="end">
          <Button size="sm" variant="outline">
            Restart
          </Button>
        </AlertActions>
        <AlertClose />
      </DismissibleAlert>
      <DismissibleAlert variant="warning" appearance="soft">
        <AlertTitle>Your card runs out this month</AlertTitle>
        <AlertDescription>Add a new one to keep your plan.</AlertDescription>
        <AlertActions placement="end">
          <Button size="sm" variant="outline">
            Update card
          </Button>
        </AlertActions>
        <AlertClose />
      </DismissibleAlert>
    </div>
  );
}
