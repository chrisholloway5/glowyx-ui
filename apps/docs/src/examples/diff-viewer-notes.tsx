"use client";

import { Comment, CommentForm, DiffComments, DiffViewer } from "glowyx-ui";
import { useState } from "react";

const before = `.menu {
  position: absolute;
  z-index: 999;
  width: 240px;
}
`;

const after = `.menu {
  position: absolute;
  z-index: 10;
  width: min(240px, 100%);
}
`;

const first = {
  line: 3,
  name: "Noor Haddad",
  time: "2026-12-22T09:30:00Z",
  text: "Does it still open above the header?",
};

export default function DiffViewerNotes() {
  const [comments, setComments] = useState([first]);
  const [line, setLine] = useState<number>();

  const lines = [...new Set([...comments.map((it) => it.line), ...(line ? [line] : [])])];
  const notes = lines.map((at) => ({
    line: at,
    content: (
      <DiffComments>
        {comments
          .filter((it) => it.line === at)
          .map(({ name, time, text }) => (
            <Comment key={time} author={{ name }} time={time} size="sm">
              {text}
            </Comment>
          ))}
        {at === line && (
          <CommentForm
            label={`Comment on line ${at}`}
            size="sm"
            onSubmit={(text) => {
              const time = new Date().toISOString();
              setComments([...comments, { line: at, name: "You", time, text }]);
              setLine(undefined);
            }}
            onCancel={() => setLine(undefined)}
          />
        )}
      </DiffComments>
    ),
  }));

  return (
    <DiffViewer
      before={before}
      after={after}
      title="menu.css"
      layout="unified"
      notes={notes}
      onLineClick={({ side, line }) => setLine(side === "after" ? line : undefined)}
      className="max-w-2xl"
    />
  );
}
