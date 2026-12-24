"use client";

import { FileItem, Message, MessageEditor } from "glowyx-ui";
import { useState } from "react";

const sent = [
  { name: "Floor plan.pdf", bytes: 840_000 },
  { name: "Kitchen.jpg", bytes: 2_100_000 },
];

export default function MessageEditorWithFiles() {
  const [files, setFiles] = useState(sent);

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageEditor
          autoFocus={false}
          defaultValue="Where would a table for six fit best?"
          hint="The two answers below will be replaced."
          changed={files.length !== sent.length}
          allowEmpty={files.length > 0}
          onSave={() => {}}
          onCancel={() => setFiles(sent)}
        >
          {files.length > 0 && (
            <ul aria-label="Files" className="flex min-w-0 flex-wrap gap-2">
              {files.map((file) => (
                <FileItem
                  key={file.name}
                  {...file}
                  layout="chip"
                  render={<li />}
                  onRemove={() => setFiles((all) => all.filter(({ name }) => name !== file.name))}
                />
              ))}
            </ul>
          )}
        </MessageEditor>
      </Message>
    </div>
  );
}
