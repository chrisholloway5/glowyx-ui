import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  type DialogContentProps,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `Line ${at + 1}`).map((text) => (
    <p key={text}>{text}</p>
  ));

interface TryProps extends DialogContentProps {
  name: string;
  count: number;
}

function Try({ name, count, ...props }: TryProps) {
  return (
    <Dialog>
      <DialogTrigger>{name}</DialogTrigger>
      <DialogContent {...props}>
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
        </DialogHeader>
        <DialogBody>{lines(count)}</DialogBody>
        <DialogFooter>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Growing() {
  const [count, setCount] = useState(1);
  return (
    <Dialog>
      <DialogTrigger>Top</DialogTrigger>
      <DialogContent position="top">
        <DialogTitle>Top</DialogTitle>
        <Button onClick={() => setCount(count + 5)}>More</Button>
        {lines(count)}
      </DialogContent>
    </Dialog>
  );
}

/** With large text on a phone: a head and a foot that leave hardly any height between them. */
function Tight({ count }: { count: number }) {
  return (
    <Dialog>
      <DialogTrigger>{`Tight ${count}`}</DialogTrigger>
      <DialogContent scroll="body">
        <DialogHeader>
          <DialogTitle>{`Tight ${count}`}</DialogTitle>
          <div style={{ height: 180 }}>Several lines of words</div>
        </DialogHeader>
        <DialogBody>
          {lines(count)}
          <input aria-label="Note" style={{ display: "block", height: 24 }} />
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button style={{ height: 130 }} />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function App() {
  return (
    <>
      <Tight count={40} />
      <Tight count={0} />
      <Try name="Long" count={200} scroll="body" />
      <Try name="Short" count={2} scroll="body" />
      <Try name="Full" count={2} scroll="body" size="full" />
      <Growing />
      <Dialog>
        <DialogTrigger>Form</DialogTrigger>
        <DialogContent scroll="body">
          <DialogHeader>
            <DialogTitle>Form</DialogTitle>
          </DialogHeader>
          <form className="glowyx contents">
            <DialogBody>{lines(200)}</DialogBody>
            <DialogFooter>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
