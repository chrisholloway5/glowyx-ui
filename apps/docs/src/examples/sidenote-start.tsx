import { Sidenote, SidenoteArea } from "glowyx-ui";

export default function SidenoteStart() {
  return (
    <SidenoteArea side="start" className="space-y-6 leading-7">
      <p>
        <Sidenote mark="none" narrow="inline" label="In short">
          <strong className="font-medium text-foreground">In short:</strong> tell us by noon, and
          you pay nothing.
        </Sidenote>
        You can cancel a table until noon on the same day. After that we charge half of what the set
        menu costs, for each person who doesn't come.
      </p>
      <p>
        <Sidenote mark="none" narrow="inline" label="In short">
          <strong className="font-medium text-foreground">In short:</strong> we wait for you for
          twenty minutes.
        </Sidenote>
        If you are late, please ring us. Without a word from you the table goes to the next guests
        after twenty minutes, and we do our best to find you another one.
      </p>
    </SidenoteArea>
  );
}
