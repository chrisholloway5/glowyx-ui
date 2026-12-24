import {
  Button,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function ResultForbidden() {
  return (
    <Result status="forbidden">
      <ResultIcon />
      <ResultTitle render={<h2 />}>You need access to Harbour redesign</ResultTitle>
      <ResultDescription>
        You are signed in as ada@example.com. Ask the owner to let you in, or use another account.
      </ResultDescription>
      <ResultActions>
        <Button>Ask for access</Button>
        <Button variant="outline">Use another account</Button>
      </ResultActions>
    </Result>
  );
}
