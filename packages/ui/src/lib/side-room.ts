/**
 * Lets a part reach 8px past its content at each side, so that a focus ring stands off the text and
 * a panel that clips doesn't cut the ring of a field at its edge. The content stays where it was.
 *
 * The caller's own `px-*` takes the padding's place, and the margin goes with it: the margin is 8px
 * only while the class `px-[8px]` is on the part. Otherwise `px-4` would put the text at 8px, and an
 * edge-to-edge accordion would scroll the page sideways. The variable is set on every part that uses
 * it, so a panel's doesn't reach a trigger inside it.
 * Kept free of "use client" so any module can import it.
 */
export const sideRoom =
  "px-[8px] -mx-(--side-room) [--side-room:0px] [&[class~='px-[8px]']]:[--side-room:8px]";
