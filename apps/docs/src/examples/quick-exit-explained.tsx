import { Callout, CalloutContent, CalloutTitle, QuickExit } from "glowyx-ui";

export default function QuickExitExplained() {
  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-4">
      <QuickExit href="https://www.example.org/" position="static" />
      <Callout>
        <CalloutTitle render={<h3 />}>If somebody may look at this device</CalloutTitle>
        <CalloutContent>
          <p>
            Press the button above, or Shift three times, and a page about nothing much opens in
            place of this one.
          </p>
          <ul>
            <li>Pages that you opened before this one stay in the browser’s history.</li>
            <li>Whoever runs the network can see the addresses that were visited.</li>
            <li>
              A private window keeps no history. A device at a library or a friend’s is safer.
            </li>
          </ul>
        </CalloutContent>
      </Callout>
    </div>
  );
}
