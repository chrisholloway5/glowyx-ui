import {
  LockedContent,
  LockedContentDescription,
  LockedContentMessage,
  LockedContentTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type lockedContent from "../content/items/locked-content.ts";

const rows = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];

export default function LockedContentVariant({
  variant,
  reason,
  size,
}: CombinationOf<typeof lockedContent>) {
  return (
    <div className="w-72 max-w-full">
      <LockedContent
        variant={variant}
        reason={reason}
        size={size}
        previewHeight="6rem"
        message={
          <LockedContentMessage>
            <LockedContentTitle>Moons of every planet</LockedContentTitle>
            <LockedContentDescription>With a picture of each.</LockedContentDescription>
          </LockedContentMessage>
        }
      >
        <ul className="text-sm">
          {rows.map((row) => (
            <li key={row} className="border-border border-b py-1.5">
              {row}
            </li>
          ))}
        </ul>
      </LockedContent>
    </div>
  );
}
