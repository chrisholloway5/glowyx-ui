"use client";

import { Button, DeletionCheck } from "glowyx-ui";

export default function DeletionCheckBasic() {
  return (
    <DeletionCheck
      thing={{ name: "Old newsletter", kind: "list" }}
      check={async () => ({ blockers: [], links: [] })}
      onDelete={() => {}}
    >
      <Button variant="outline">Delete list</Button>
    </DeletionCheck>
  );
}
