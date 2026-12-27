import { Code } from "glowyx-ui";

export default function InlineCodeTones() {
  return (
    <ul className="grid gap-3 text-sm">
      <li>
        <Code tone="success">200</Code> The order was saved.
      </li>
      <li>
        <Code tone="warning">429</Code> Too many requests: wait a minute.
      </li>
      <li>
        <Code tone="error">503</Code> The service is down.
      </li>
      <li>
        <Code variant="outline" tone="primary">
          beta
        </Code>{" "}
        The address may still change.
      </li>
    </ul>
  );
}
