// A trigger for each frame: Dialog, Alert Dialog, and Drawer from each side. frames.spec.ts opens them by name.
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const sides = ["top", "right", "bottom", "left"] as const;

/** A break of its own, so the title takes two lines in any font. */
const twoLines = (
  <>
    Rename
    <br />
    this project
  </>
);

function App() {
  return (
    <main>
      <Dialog>
        <DialogTrigger>Dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger>Two-line dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{twoLines}</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <AlertDialog>
        <AlertDialogTrigger>Alert dialog</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogClose>Cancel</AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>
      {sides.map((side) => (
        <Drawer key={side} side={side}>
          <DrawerTrigger>{`Drawer ${side}`}</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Filters</DrawerTitle>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      ))}
      <Drawer>
        <DrawerTrigger>Two-line drawer</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{twoLines}</DrawerTitle>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
