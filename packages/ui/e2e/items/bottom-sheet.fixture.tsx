import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetFooter,
  BottomSheetHeader,
  type BottomSheetProps,
  BottomSheetTitle,
  BottomSheetTrigger,
  Button,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const lines = Array.from({ length: 60 }, (_, at) => `Line ${at + 1}`).map((text) => (
  <p key={text}>{text}</p>
));

function Try({ name, ...props }: Omit<BottomSheetProps, "children"> & { name: string }) {
  return (
    <BottomSheet {...props}>
      <BottomSheetTrigger>{name}</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader>
          <BottomSheetTitle>{name}</BottomSheetTitle>
        </BottomSheetHeader>
        <BottomSheetBody>{lines}</BottomSheetBody>
        <BottomSheetFooter>
          <BottomSheetClose render={<Button />}>Done</BottomSheetClose>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}

function App() {
  const [presses, setPresses] = useState(0);
  return (
    <div style={{ height: 3000, paddingTop: 600 }}>
      <Try name="Heights" snapPoints={[0.25, 0.5, 1]} />
      <Try name="Low" snapPoints={[0.25, 0.5]} />
      <Try name="One" snapPoints={[0.5]} />
      <BottomSheet snapPoints={[0.25, 1]}>
        <BottomSheetTrigger>Bare</BottomSheetTrigger>
        <BottomSheetContent>
          <BottomSheetTitle>Bare</BottomSheetTitle>
          <div style={{ height: 400 }} />
          <button type="button">Deep</button>
        </BottomSheetContent>
      </BottomSheet>
      <Try name="Kept" dismissible={false} />
      <Try name="Map" snapPoints={["10rem", 1]} modal={false} />
      <button type="button" onClick={() => setPresses(presses + 1)}>
        Pressed {presses}
      </button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
