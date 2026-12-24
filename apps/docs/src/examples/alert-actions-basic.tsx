import { Alert, AlertActions, AlertDescription, AlertTitle, Button } from "glowyx-ui";

export default function AlertActionsBasic() {
  return (
    <Alert variant="error" className="w-full max-w-md">
      <AlertTitle>The backup stopped</AlertTitle>
      <AlertDescription>
        The connection was lost after 3 of 12 files. The files that are done are safe.
      </AlertDescription>
      <AlertActions>
        <Button size="sm" variant="outline">
          Try again
        </Button>
        <Button size="sm" variant="ghost">
          Show details
        </Button>
      </AlertActions>
    </Alert>
  );
}
