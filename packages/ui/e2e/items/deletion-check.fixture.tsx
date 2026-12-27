import { Button, DeletionCheck } from "glowyx-ui";

const long = "Pneumonoultramicroscopicsilicovolcanoconiosis";

export function Move() {
  return (
    <DeletionCheck
      thing={{ name: `${long} ${long}`, kind: "team" }}
      confirmText={long}
      check={async () => ({
        blockers: [],
        links: [
          {
            kind: "deal",
            label: long,
            count: 234,
            examples: [{ id: "1", title: long }],
            ways: ["delete", "move"],
          },
        ],
      })}
      movePicker={(_, onChoose) => <Button onClick={() => onChoose("x")}>Pick another</Button>}
      onDelete={() => {}}
    >
      <Button>Delete team</Button>
    </DeletionCheck>
  );
}
