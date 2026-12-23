import { Alert, AlertDescription, AlertTitle } from "glowyx-ui";

export default function AlertStatus() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Alert variant="info">
        <AlertTitle>Update available</AlertTitle>
        <AlertDescription>Version 2.4 is ready to install.</AlertDescription>
      </Alert>
      <Alert variant="success">
        <AlertTitle>Payment received</AlertTitle>
        <AlertDescription>We emailed you a receipt.</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <AlertTitle>Storage almost full</AlertTitle>
        <AlertDescription>You've used 9 GB of your 10 GB.</AlertDescription>
      </Alert>
      <Alert variant="error">
        <AlertTitle>Upload failed</AlertTitle>
        <AlertDescription>The file is larger than 25 MB.</AlertDescription>
      </Alert>
    </div>
  );
}
