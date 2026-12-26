import {
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  type ExpandingCardProps,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><path fill="teal" d="M0 0h400v300H0z"/></svg>')}`;

function Story({ lines = 2, ...props }: ExpandingCardProps & { lines?: number }) {
  return (
    <ExpandingCard {...props}>
      <ExpandingCardPreview style={{ width: 220, paddingTop: 0 }}>
        <ExpandingCardShared name="cover" style={{ aspectRatio: "4 / 3" }}>
          <img src={picture} alt="" />
        </ExpandingCardShared>
        <h2 style={{ margin: "0 16px", fontSize: 16 }}>
          <ExpandingCardTrigger>Story</ExpandingCardTrigger>
        </h2>
      </ExpandingCardPreview>
      <ExpandingCardContent>
        <ExpandingCardClose />
        <ExpandingCardShared name="cover" style={{ aspectRatio: "16 / 9" }}>
          <img src={picture} alt="Teal" />
        </ExpandingCardShared>
        <div style={{ padding: 24 }}>
          <ExpandingCardTitle>The whole story</ExpandingCardTitle>
          {Array.from({ length: lines }, (_, i) => `Line ${i + 1}`).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </ExpandingCardContent>
    </ExpandingCard>
  );
}

export function Plain() {
  return (
    <div style={{ padding: "60px 40px", height: 2400 }}>
      <Story duration={0.6} />
    </div>
  );
}

export function Long() {
  return <Story lines={80} />;
}

export function Arrived() {
  return <Story defaultOpen duration={3} />;
}

export function Disabled() {
  return (
    <ExpandingCard>
      <ExpandingCardPreview style={{ width: 220 }}>
        <ExpandingCardTrigger disabled>Story</ExpandingCardTrigger>
      </ExpandingCardPreview>
    </ExpandingCard>
  );
}

function Message() {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  return <input ref={field} aria-label="Message" />;
}

/** The view closes for something else in the page. */
export function LeadsOn() {
  const [open, setOpen] = useState(false);
  const [writes, setWrites] = useState(false);
  return (
    <>
      <ExpandingCard open={open} onOpenChange={setOpen}>
        <ExpandingCardPreview style={{ width: 220 }}>
          <ExpandingCardTrigger>Story</ExpandingCardTrigger>
        </ExpandingCardPreview>
        <ExpandingCardContent>
          <ExpandingCardTitle>The whole story</ExpandingCardTitle>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setWrites(true);
            }}
          >
            Write to us
          </button>
        </ExpandingCardContent>
      </ExpandingCard>
      {writes && <Message />}
    </>
  );
}

/** The owner takes the card away while its view is open. */
export function Filtered() {
  const [open, setOpen] = useState(false);
  const [there, setThere] = useState(true);
  return (
    <ExpandingCard open={open} onOpenChange={setOpen}>
      {there && (
        <ExpandingCardPreview style={{ width: 220 }}>
          <ExpandingCardTrigger>Story</ExpandingCardTrigger>
        </ExpandingCardPreview>
      )}
      <ExpandingCardContent>
        <ExpandingCardTitle>The whole story</ExpandingCardTitle>
        <button type="button" onClick={() => setThere(false)}>
          Archive
        </button>
      </ExpandingCardContent>
    </ExpandingCard>
  );
}
