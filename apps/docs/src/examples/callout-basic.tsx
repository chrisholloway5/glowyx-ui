import { Callout, CalloutContent, CalloutTitle } from "glowyx-ui";

export default function CalloutBasic() {
  return (
    <Callout tone="info" className="w-full max-w-lg">
      <CalloutTitle>Exports keep their time zone</CalloutTitle>
      <CalloutContent>
        Times in the file are in the time zone of your workspace, not in that of your computer.
      </CalloutContent>
    </Callout>
  );
}
