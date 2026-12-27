import { cn } from "cn";
import type { ComponentPropsWithoutRef, CSSProperties } from "react";
import { type DepartmentId, departments, plaster } from "@/content/shop";

export interface WallProps extends ComponentPropsWithoutRef<"div"> {
  /** Whose paint it has. Without one it is plain plaster. */
  of?: DepartmentId | undefined;
}

/** A painted wall over the whole width. What stands on it takes its colours from it: see app/globals.css. */
export function Wall({ of, className, style, ...props }: WallProps) {
  const paint = departments.find(({ id }) => id === of)?.wall ?? plaster;
  return (
    <div
      {...props}
      className={cn("wall", className)}
      style={{ "--wall-day": paint.day, "--wall-night": paint.night, ...style } as CSSProperties}
    />
  );
}
