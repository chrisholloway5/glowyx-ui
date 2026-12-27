import { DraftNotice } from "glowyx-ui";

export function Form() {
  return (
    <form style={{ padding: 24, width: 320 }}>
      <DraftNotice
        draft={{ savedAt: "2026-05-05T14:20:00Z" }}
        now="2026-05-07T10:00:00Z"
        undoMs={600}
        onContinue={() => {}}
        onCompare={() => {}}
        onDiscard={() => {
          document.body.dataset.thrown = String(Number(document.body.dataset.thrown ?? 0) + 1);
        }}
      />
      <input aria-label="Title" />
    </form>
  );
}
