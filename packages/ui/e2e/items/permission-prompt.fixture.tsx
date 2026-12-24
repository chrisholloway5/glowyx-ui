import { Button, PermissionPrompt } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Dialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Find shops</Button>
      <PermissionPrompt
        variant="dialog"
        permission="geolocation"
        title="Shops near you"
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

function Place() {
  const [place, setPlace] = useState("");
  return (
    <>
      <PermissionPrompt
        permission="geolocation"
        title="Know what is near"
        description="We use your location once, to sort the list."
        onGranted={({ coords }) => setPlace(`${coords.latitude}, ${coords.longitude}`)}
      >
        <p>Your location is known</p>
      </PermissionPrompt>
      <output>{place}</output>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Place />
    <Dialog />
  </>,
);
