import {
  Link,
  MaintenanceIllustration,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";

export default function ErrorIllustrationsMaintenance() {
  return (
    <Result status="info" statusLabel={null}>
      <ResultIcon>
        <MaintenanceIllustration size="lg" />
      </ResultIcon>
      <ResultTitle render={<h2 />}>Back at 14:00</ResultTitle>
      <ResultDescription>
        We are moving to a faster server. Your orders and files are safe, and this page opens by
        itself when we are done.
      </ResultDescription>
      <ResultActions>
        <Link href="#status">See how it is going</Link>
      </ResultActions>
    </Result>
  );
}
