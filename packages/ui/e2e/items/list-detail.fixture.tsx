import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const names = Array.from({ length: 40 }, (_, i) => `Letter ${i + 1}`);

function Mail({ label, first, resizable }: { label: string; first?: string; resizable?: boolean }) {
  const [name, setName] = useState<string | null>(first ?? null);
  return (
    <div data-testid={label} style={{ width: 400, height: 300, marginBottom: 20 }}>
      <ListDetail
        open={name !== null}
        onOpenChange={(open) => {
          if (!open) setName(null);
        }}
        listWidth={50}
        resizable={resizable}
      >
        <ListDetailList label={`${label} list`}>
          {names.map((each) => (
            <button
              type="button"
              key={each}
              onClick={() => setName(each)}
              style={{ display: "block", height: 40, width: "100%" }}
            >
              {each}
            </button>
          ))}
        </ListDetailList>
        <ListDetailContent label={`${label} content`} restoreKey={name ?? undefined}>
          {name === null ? (
            <ListDetailEmpty>Nothing chosen</ListDetailEmpty>
          ) : (
            <>
              <ListDetailBack label="Letters" />
              <h2>{name}</h2>
              <div style={{ height: 900 }}>Text</div>
              <a href="#end">Last link</a>
            </>
          )}
        </ListDetailContent>
      </ListDetail>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Mail label="plain" />
      <Mail label="deep" first="Letter 30" />
      <Mail label="resizable" resizable />
    </>,
  );
}
