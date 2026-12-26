"use client";

import { Button, useShare } from "glowyx-ui";

export default function ShareActionsOwnButton() {
  const { canShare, share, copied } = useShare({
    url: "https://kelpworth.example/invite/7f2k",
    title: "Row with us on Saturday",
  });
  return (
    <Button onClick={(event) => void share(undefined, { near: event.currentTarget })}>
      {copied ? "Link copied" : canShare ? "Invite a friend" : "Copy your invitation"}
    </Button>
  );
}
