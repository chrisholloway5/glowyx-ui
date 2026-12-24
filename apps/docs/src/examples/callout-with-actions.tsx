import { Button, Callout, CalloutActions, CalloutContent, CalloutTitle } from "glowyx-ui";

export default function CalloutWithActions() {
  return (
    <Callout tone="warning" className="w-full max-w-lg">
      <CalloutTitle>Your trial ends on Friday</CalloutTitle>
      <CalloutContent>
        After that your projects are read-only. Nothing is deleted for 90 days.
      </CalloutContent>
      <CalloutActions>
        <Button size="sm">Choose a plan</Button>
        <Button size="sm" variant="outline">
          Export everything
        </Button>
      </CalloutActions>
    </Callout>
  );
}
