"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Input,
  Label,
  Link,
  useLeaveGuard,
} from "glowyx-ui";
import { useState } from "react";

const save = (_name: string) => new Promise((resolve) => setTimeout(resolve, 900));

export default function UseLeaveGuardSaveFirst() {
  const [saved, setSaved] = useState("Harbour redesign");
  const [name, setName] = useState(saved);
  const [saving, setSaving] = useState(false);
  const { blocked, proceed, stay } = useLeaveGuard(name !== saved);

  async function saveIt() {
    setSaving(true);
    await save(name);
    setSaving(false);
    // Nothing is unsaved any more, so whoever wanted to leave now does.
    setSaved(name);
  }

  return (
    <div className="grid w-full max-w-sm gap-4">
      <div className="grid gap-2">
        <Label htmlFor="leave-guard-project">Project name</Label>
        <Input
          id="leave-guard-project"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button onClick={saveIt} loading={saving}>
          Save
        </Button>
        <Link href="https://chrisholloway5.github.io/glowyx-ui/docs/components/">
          Back to the overview
        </Link>
      </div>
      <AlertDialog open={blocked !== null} onOpenChange={(open) => !open && !saving && stay()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save the new name first?</AlertDialogTitle>
            <AlertDialogDescription>
              The project is still called {saved} for everyone else.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="ghost" onClick={stay} disabled={saving}>
              Keep editing
            </Button>
            <Button variant="outline" onClick={proceed} disabled={saving}>
              Don't save
            </Button>
            <Button onClick={saveIt} loading={saving}>
              Save and leave
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
