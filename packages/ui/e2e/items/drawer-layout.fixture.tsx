import {
  Button,
  Drawer,
  DrawerBar,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  type DrawerSide,
  DrawerTitle,
  DrawerTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const lines = Array.from({ length: 200 }, (_, at) => `Line ${at + 1}`).map((text) => (
  <p key={text}>{text}</p>
));

function Records() {
  const [record, setRecord] = useState<string>();
  const [open, setOpen] = useState(false);
  const [presses, setPresses] = useState(0);
  return (
    <>
      {["Ada", "Ben"].map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => {
            setRecord(name);
            setOpen(true);
          }}
        >
          Row {name}
        </button>
      ))}
      <button type="button" onClick={() => setPresses(presses + 1)}>
        Pressed {presses}
      </button>
      <Drawer open={open} onOpenChange={setOpen} modal={false} disablePointerDismissal>
        <DrawerContent backdrop="none" scroll="body">
          <DrawerBar>{`Record ${record}`}</DrawerBar>
          <DrawerBody>
            <input aria-label="Note" />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
}

function Sized({ side }: { side: DrawerSide }) {
  const [width, setWidth] = useState<number>();
  return (
    <Drawer side={side}>
      <DrawerTrigger>Sized {side}</DrawerTrigger>
      <DrawerContent
        scroll="body"
        resizable
        defaultWidth={400}
        minWidth={300}
        maxWidth={600}
        onWidthChange={setWidth}
      >
        <DrawerHeader>
          <DrawerTitle>Sized</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <output>{width}</output>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

/** A size that changes while it is open, and a bar with more in it than a small screen holds. */
function Growing() {
  const [size, setSize] = useState<"sm" | "lg">("sm");
  return (
    <Drawer>
      <DrawerTrigger>Growing</DrawerTrigger>
      <DrawerContent scroll="body" resizable size={size}>
        <DrawerBar
          start={<Button size="icon-sm" aria-label="Back" />}
          end={<Button size="icon-sm" aria-label="Share" />}
        >
          Growing
        </DrawerBar>
        <DrawerBody>
          <button type="button" onClick={() => setSize("lg")}>
            Larger
          </button>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

/** With large text on a phone: a head and a foot that leave hardly any height between them. */
const Tight = () => (
  <Drawer>
    <DrawerTrigger>Tight</DrawerTrigger>
    <DrawerContent scroll="body">
      <DrawerHeader>
        <DrawerTitle>Tight</DrawerTitle>
        <div style={{ height: 220 }}>Several lines of words</div>
      </DrawerHeader>
      <DrawerBody>{lines}</DrawerBody>
      <DrawerFooter>
        <DrawerClose render={<Button style={{ height: 130 }} />}>Done</DrawerClose>
      </DrawerFooter>
    </DrawerContent>
  </Drawer>
);

function App() {
  return (
    <>
      <Tight />
      <Records />
      <Sized side="right" />
      <Sized side="left" />
      <Growing />
      <Drawer>
        <DrawerTrigger>Long</DrawerTrigger>
        <DrawerContent scroll="body">
          <DrawerHeader>
            <DrawerTitle>Long</DrawerTitle>
          </DrawerHeader>
          <DrawerBody>{lines}</DrawerBody>
          <DrawerFooter>
            <DrawerClose render={<Button />}>Done</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <Drawer>
        <DrawerTrigger>Floating</DrawerTrigger>
        <DrawerContent variant="floating">
          <DrawerTitle>Floating</DrawerTitle>
        </DrawerContent>
      </Drawer>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
