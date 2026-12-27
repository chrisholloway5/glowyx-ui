"use client";

import { FileUpload, MessageForm } from "glowyx-ui";

// Outside of the component: made anew at each render, it would lose the files.
const controls = { files: FileUpload };

export default function MessageFormFiles() {
  return (
    <MessageForm
      className="max-w-lg"
      controls={controls}
      fields={[
        "email",
        "message",
        {
          name: "files",
          label: "Pictures",
          description: "Of the part that is broken, if you can.",
          props: { accept: "image/*", maxFiles: 3, maxSize: 10_000_000 },
        },
      ]}
      onSend={async (_, { formData, signal }) => {
        // The files are in the form's data: await fetch("/api/contact", { method: "POST", body: formData, signal })
        console.log([...formData.keys()], signal.aborted);
      }}
      sentDetails={({ message }) => (
        <details>
          <summary className="w-fit cursor-pointer text-muted-foreground">What you wrote</summary>
          <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{message}</p>
        </details>
      )}
    />
  );
}
