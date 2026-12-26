import { cn } from "cn";
import { type PictureName, pictures } from "@/content/pictures";
import { addressOf } from "@/content/site";

export interface RoomPictureProps {
  name: PictureName;
  /** It is what people see first, so the one of the night is fetched before all else. */
  first?: boolean;
  /** Behind words it is decoration, and a screen reader passes over it. */
  behind?: boolean;
  className?: string;
}

/**
 * The same place by lamplight and by day. The browser loads the one that is seen, and the other when somebody
 * presses the lamp. Both have their size from the start, so nothing moves when they arrive.
 */
export function RoomPicture({ name, first = false, behind = false, className }: RoomPictureProps) {
  const { alt, wide, phone } = pictures[name];
  const draw = (mode: "dark" | "light") => (
    <picture className={mode === "dark" ? "hidden dark:contents" : "contents dark:hidden"}>
      <source
        media="(width < 40rem)"
        srcSet={addressOf(`/pictures/${name}-phone-${mode}.webp`)}
        width={phone[0]}
        height={phone[1]}
      />
      <img
        src={addressOf(`/pictures/${name}-${mode}.webp`)}
        width={wide[0]}
        height={wide[1]}
        alt={behind ? "" : alt}
        loading={first && mode === "dark" ? "eager" : "lazy"}
        fetchPriority={first && mode === "dark" ? "high" : undefined}
        decoding="async"
        className={cn("block h-auto w-full", className)}
      />
    </picture>
  );
  return (
    <>
      {draw("dark")}
      {draw("light")}
    </>
  );
}
