import {
  Button,
  ConfirmDialog,
  Menu,
  MenuContent,
  MenuLinkItem,
  MenuTrigger,
  useLeaveGuard,
} from "glowyx-ui";
import { useState } from "react";

export function Form() {
  const [text, setText] = useState("");
  const { blocked, proceed, stay } = useLeaveGuard(text !== "");
  return (
    <>
      <input aria-label="Text" value={text} onChange={(event) => setText(event.target.value)} />
      <a href="/elsewhere">Elsewhere</a>
      <Menu>
        <MenuTrigger render={<Button />}>Pages</MenuTrigger>
        <MenuContent>
          <MenuLinkItem href="/elsewhere">From the menu</MenuLinkItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && stay()}
        title="Leave?"
        action="Leave"
        cancel="Stay"
        onConfirm={proceed}
      />
    </>
  );
}
