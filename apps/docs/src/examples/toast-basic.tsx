"use client";

import { Button, toast } from "glowyx-ui";

export default function ToastBasic() {
  return (
    <Button
      onClick={() => toast.success("Changes saved", { description: "Your profile is up to date." })}
    >
      Save changes
    </Button>
  );
}
