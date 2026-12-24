import { Message, MessageContent, MessageEditor, MessageFooter } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const answer = "The view from the bridge is the best one, and it costs nothing. ".repeat(12);

function Turn({ start }: { start: string }) {
  const [text, setText] = useState(start);
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Message from="user">
        {editing ? (
          <MessageEditor
            defaultValue={text}
            hint="The answer below will be replaced."
            onCancel={() => setEditing(false)}
            onSave={(next) => {
              setText(next);
              setEditing(false);
            }}
          />
        ) : (
          <MessageContent>{text}</MessageContent>
        )}
        <MessageFooter>
          <button type="button" onClick={() => setEditing(true)}>
            Edit {start}
          </button>
        </MessageFooter>
      </Message>
      <Message from="assistant">
        <MessageContent>{answer}</MessageContent>
      </Message>
    </>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main style={{ width: 600 }}>
      {["one", "two", "three", "four", "five", "six"].map((start) => (
        <Turn key={start} start={start} />
      ))}
    </main>,
  );
}
