// The ways shadcn's own components use Button. They compile against the button this app came with,
// and have to compile against ours too: that is what someone gets who takes our Button instead.
import type { ComponentProps } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

type LinkProps = Pick<ComponentProps<typeof Button>, "size"> & ComponentProps<"a">;

/** As in shadcn's pagination, which hands a size on. */
export function PageLink({ size = "icon", ...props }: LinkProps) {
  return <Button variant="ghost" size={size} nativeButton={false} render={<a {...props} />} />;
}

/** As in shadcn's alert-dialog, which takes whatever Button takes. */
export function Action({
  variant = "default",
  size = "default",
  ...props
}: ComponentProps<typeof Button>) {
  return <Button data-slot="action" variant={variant} size={size} {...props} />;
}

export function Calls() {
  return (
    <div>
      <Button>Save</Button>
      <Button size="default">Save</Button>
      <Button size="sm" variant="secondary">
        Save
      </Button>
      <Button size="lg" variant="outline">
        Save
      </Button>
      <Button size="icon" variant="link" aria-label="Save" />
      <Button size="icon-xs" variant="ghost" aria-label="Clear" />
      <Button size="icon-sm" variant="ghost" aria-label="Close" />
      <Button size="icon-lg" variant="destructive" aria-label="Delete" />
      <PageLink href="?page=2" size="default">
        Next
      </PageLink>
      <Action>Continue</Action>
      <a href="/start" className={buttonVariants({ variant: "outline", size: "default" })}>
        Start
      </a>
      <a href="/close" className={buttonVariants({ size: "icon-sm", className: "ms-auto" })}>
        Close
      </a>
    </div>
  );
}
