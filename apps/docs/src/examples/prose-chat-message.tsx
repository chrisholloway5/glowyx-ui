import { Message, MessageContent, Prose } from "glowyx-ui";

export default function ProseChatMessage() {
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>How do I get wax out of a tablecloth?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          <Prose size="sm" spacing="tight" measure="none">
            <p>With cold first, then with heat:</p>
            <ol>
              <li>
                Put the cloth into the freezer for <strong>an hour</strong> and break off what comes
                off.
              </li>
              <li>Lay kitchen paper on both sides of the stain.</li>
              <li>Iron over it on low, and change the paper until it stays dry.</li>
            </ol>
            <h3>If colour is left</h3>
            <p>
              Dab it with spirit and wash at the heat on the label. Try a corner first: some dyes
              run.
            </p>
          </Prose>
        </MessageContent>
      </Message>
    </div>
  );
}
