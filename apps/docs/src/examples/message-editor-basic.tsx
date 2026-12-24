"use client";

import { Button, Message, MessageContent, MessageEditor, MessageFooter } from "glowyx-ui";
import { Pencil } from "lucide-react";
import { useState } from "react";

export default function MessageEditorBasic() {
  const [text, setText] = useState("Plan a day in Porto for two people who like to walk.");
  const [editing, setEditing] = useState(false);

  return (
    <div className="w-full max-w-xl">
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
        <MessageFooter className={editing ? "hidden" : "opacity-100"}>
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
        </MessageFooter>
      </Message>
      <Message from="assistant">
        <MessageContent>
          Begin at the cathedral, go down through Ribeira to the river, and cross the lower deck of
          the bridge. Have lunch in Gaia, and walk back along the north bank to the gardens of the
          Crystal Palace for the evening light. That is about eight kilometres.
        </MessageContent>
      </Message>
    </div>
  );
}
