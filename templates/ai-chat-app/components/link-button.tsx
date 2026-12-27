import { cn } from "cn";
import { type ButtonProps, buttonVariants } from "glowyx-ui";
import type { ComponentProps } from "react";

type LinkButtonProps = ComponentProps<"a"> & Pick<ButtonProps, "variant" | "size">;

/** A link that looks like a button. It stays a link: for a screen reader, and for opening it in another tab. */
export function LinkButton({ variant, size, className, children, ...props }: LinkButtonProps) {
  return (
    <a {...props} className={cn(buttonVariants({ variant, size }), className)}>
      {children}
    </a>
  );
}
