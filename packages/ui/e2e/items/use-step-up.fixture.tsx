// A sensitive action from a menu and from a button, with a server that answers at once or late.
import {
  Button,
  type ConfirmIdentityProps,
  ConfirmPopover,
  ConfirmPopoverContent,
  ConfirmPopoverTrigger,
  Dialog,
  DialogContent,
  DialogTitle,
  type FormResult,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  StepUpProvider,
  useStepUp,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

let known = false;
async function remove(delay: number): Promise<FormResult> {
  if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
  return known ? { ok: true } : { ok: false, stepUp: true };
}

function Confirm({ open, onOpenChange, action, verify }: ConfirmIdentityProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Confirm to {action}</DialogTitle>
        <input aria-label="Password" />
        <Button onClick={() => verify("password", "right")}>Confirm</Button>
      </DialogContent>
    </Dialog>
  );
}

function Actions() {
  const protect = useStepUp();
  const [said, setSaid] = useState("");
  const run = async (delay: number) => {
    const result = await protect(() => remove(delay), { action: "delete it" });
    setSaid(result.ok ? "Deleted" : "Called off");
  };
  return (
    <>
      <Menu>
        <MenuTrigger render={<Button />}>More</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={() => run(0)}>Delete at once</MenuItem>
          <MenuItem onClick={() => run(400)}>Delete late</MenuItem>
        </MenuContent>
      </Menu>
      <Button onClick={() => run(0)}>Delete</Button>
      <ConfirmPopover onConfirm={() => run(200)}>
        <ConfirmPopoverTrigger render={<Button />}>Remove</ConfirmPopoverTrigger>
        <ConfirmPopoverContent title="Remove it?" action="Yes, remove it" cancel="Keep it" />
      </ConfirmPopover>
      <output>{said}</output>
    </>
  );
}

function Page() {
  return (
    <StepUpProvider
      methods={["password"]}
      dialog={Confirm}
      verify={async () => {
        known = true;
        return { ok: true };
      }}
    >
      <Actions />
    </StepUpProvider>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
