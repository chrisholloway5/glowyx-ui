"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  Input,
  WorkspaceSwitcher,
  WorkspaceSwitcherAction,
  WorkspaceSwitcherContent,
  WorkspaceSwitcherTrigger,
} from "glowyx-ui";
import { Settings2 } from "lucide-react";
import { useState } from "react";

const personal = { id: "mira", name: "Mira Okafor", detail: "Only you" };

export default function WorkspaceSwitcherGroups() {
  const [teams, setTeams] = useState([
    { id: "harbour", name: "Harbour Team", detail: "12 people" },
    { id: "lakeside", name: "Lakeside Clinic", detail: "38 people" },
  ]);
  const [current, setCurrent] = useState("mira");
  const [making, setMaking] = useState(false);

  function make(data: FormData) {
    const id = `team-${teams.length + 1}`;
    setTeams([...teams, { id, name: String(data.get("name")), detail: "Only you" }]);
    setCurrent(id);
    setMaking(false);
  }

  return (
    <>
      <WorkspaceSwitcher
        items={[
          { label: "Personal", items: [personal] },
          { label: "Teams", items: teams },
        ]}
        value={current}
        onValueChange={setCurrent}
      >
        <WorkspaceSwitcherTrigger variant="outline" />
        <WorkspaceSwitcherContent>
          <WorkspaceSwitcherAction onClick={() => setMaking(true)}>
            New team
          </WorkspaceSwitcherAction>
          <WorkspaceSwitcherAction icon={<Settings2 />} href="#">
            Manage teams
          </WorkspaceSwitcherAction>
        </WorkspaceSwitcherContent>
      </WorkspaceSwitcher>

      <Dialog open={making} onOpenChange={setMaking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New team</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              make(new FormData(event.currentTarget));
            }}
          >
            <Field name="name">
              <FieldLabel>Name</FieldLabel>
              <Input required autoComplete="off" />
            </Field>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button type="submit">Make the team</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
