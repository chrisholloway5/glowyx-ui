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
export const Middling = () => <Locked variant="veil" rows={5} />;
/** A message that its place is too low for. */
export const Wordy = () => (
  <div style={{ width: 280 }}>
    <Locked
      variant="veil"
      rows={5}
      message={
        <LockedContentMessage>
          <LockedContentTitle>All the orders of the last ten years, by month</LockedContentTitle>
          <LockedContentDescription>
            They come with the plan for teams, which costs a little more than yours and can be tried
            for a month. Whoever pays your bill can change it.
          </LockedContentDescription>
          <LockedContentActions>
            <Button>Compare plans</Button>
            <Button variant="outline">Ask for it</Button>
          </LockedContentActions>
        </LockedContentMessage>
      }
    />
  </div>
);
export const Fade = () => <Locked rows={12} />;
