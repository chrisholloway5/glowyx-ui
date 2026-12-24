import {
  Button,
  LockedContent,
  LockedContentActions,
  LockedContentDescription,
  LockedContentMessage,
  type LockedContentProps,
  LockedContentTitle,
} from "glowyx-ui";
import { useState } from "react";

function Locked({ rows, ...props }: Partial<LockedContentProps> & { rows: number }) {
  const [locked, setLocked] = useState(true);
  return (
    <LockedContent
      locked={locked}
      message={
        <LockedContentMessage>
          <LockedContentTitle>All the orders</LockedContentTitle>
          <LockedContentDescription>With a plan.</LockedContentDescription>
          <LockedContentActions>
            <Button onClick={() => setLocked(false)}>Open</Button>
          </LockedContentActions>
        </LockedContentMessage>
      }
      {...props}
    >
      <a href="#more">More</a>
      {Array.from({ length: rows }, (_, row) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: they never change
        <div key={row} style={{ height: 40 }}>
          Order {row + 1}
        </div>
      ))}
    </LockedContent>
  );
}

export const Long = () => (
  <>
    <button type="button">Before</button>
    <Locked variant="blur" rows={60} />
    <button type="button">After</button>
  </>
);
export const Low = () => <Locked variant="veil" rows={2} />;
export const Fade = () => <Locked rows={12} />;
