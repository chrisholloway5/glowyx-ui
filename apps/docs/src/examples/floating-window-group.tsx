"use client";

import {
  Button,
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowGroup,
  type FloatingWindowGroupActions,
  FloatingWindowHeader,
  FloatingWindowTitle,
  FloatingWindowTrigger,
} from "glowyx-ui";
import { useRef } from "react";

const orders = [
  { id: "1042", place: "top-left", text: "Two desk lamps for Ana Silva, paid on Tuesday." },
  { id: "1043", place: "top-right", text: "A shelf for Ben Okafor, waiting for the address." },
  { id: "1044", place: "bottom-right", text: "Four chairs for Mira Lindt, sent this morning." },
] as const;

export default function FloatingWindowGroupExample() {
  const group = useRef<FloatingWindowGroupActions>(null);
  return (
    <FloatingWindowGroup actionsRef={group}>
      <div className="flex flex-wrap justify-center gap-2">
        {orders.map(({ id, place, text }) => (
          <FloatingWindow
            key={id}
            initialPlacement={place}
            defaultSize={{ width: 300, height: 180 }}
          >
            <FloatingWindowTrigger render={<Button variant="outline" />}>
              Order {id}
            </FloatingWindowTrigger>
            <FloatingWindowContent>
              <FloatingWindowHeader>
                <FloatingWindowTitle>Order {id}</FloatingWindowTitle>
                <FloatingWindowControls />
              </FloatingWindowHeader>
              <FloatingWindowBody>{text}</FloatingWindowBody>
            </FloatingWindowContent>
          </FloatingWindow>
        ))}
        <Button onClick={() => group.current?.cascade()}>Put in order</Button>
      </div>
    </FloatingWindowGroup>
  );
}
