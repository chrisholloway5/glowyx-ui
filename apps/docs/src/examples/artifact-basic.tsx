"use client";

import {
  Artifact,
  ArtifactActions,
  ArtifactCard,
  ArtifactContent,
  ArtifactCopy,
  ArtifactDownload,
  ArtifactHeader,
  ArtifactTitle,
  Message,
  MessageContent,
  Prose,
} from "glowyx-ui";
import { useState } from "react";

const letter = `Dear neighbours,

On Saturday the 14th we are planting the tree in the yard. Come at ten, and bring gloves if you have some.

There will be soup at noon. Tell Ines on the second floor if you don't eat meat.`;

export default function ArtifactBasic() {
  const [open, setOpen] = useState(true);

  return (
    <div className="relative flex h-96 w-full max-w-3xl overflow-hidden rounded-lg border border-border">
      <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <Message from="user">
          <MessageContent>Write a note to the neighbours about the tree.</MessageContent>
        </Message>
        <Message from="assistant">
          <MessageContent>Here it is. Shall I make it shorter?</MessageContent>
          <ArtifactCard
            title="Note to the neighbours"
            kind="Document"
            active={open}
            onClick={() => setOpen(!open)}
          />
        </Message>
      </div>
      {open && (
        <Artifact
          title="Note to the neighbours"
          kind="Document"
          onClose={() => setOpen(false)}
          className="absolute inset-0 sm:static sm:w-3/5"
        >
          <ArtifactHeader>
            <ArtifactTitle level={3} />
            <ArtifactActions>
              <ArtifactCopy text={() => letter} />
              <ArtifactDownload file={() => letter} fileName="neighbours.txt" />
            </ArtifactActions>
          </ArtifactHeader>
          <ArtifactContent>
            <Prose>
              {letter.split("\n\n").map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </Prose>
          </ArtifactContent>
        </Artifact>
      )}
    </div>
  );
}
