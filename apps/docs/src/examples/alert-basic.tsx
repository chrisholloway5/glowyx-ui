import { Alert, AlertDescription, AlertTitle } from "glowyx-ui";

export default function AlertBasic() {
  return (
    <Alert variant="info" className="w-full max-w-md">
      <AlertTitle>New sign-in</AlertTitle>
      <AlertDescription>Someone signed in to your account from a new browser.</AlertDescription>
    </Alert>
  );
}
