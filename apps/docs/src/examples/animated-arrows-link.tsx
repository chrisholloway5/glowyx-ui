import { AnimatedArrowRightIcon, AnimatedExternalLinkIcon, Link } from "glowyx-ui";

export default function AnimatedArrowsLink() {
  return (
    <div className="flex max-w-md flex-col gap-3">
      <h3 className="font-semibold text-lg">Moving to the new editor</h3>
      <p className="text-muted-foreground">
        Your documents come with you. Most teams need an afternoon.
      </p>
      <p className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="#guide" className="inline-flex items-center gap-1.5">
          Read the guide <AnimatedArrowRightIcon size="sm" />
        </Link>
        <Link href="#status" className="inline-flex items-center gap-1.5">
          Service status <AnimatedExternalLinkIcon size="sm" />
        </Link>
      </p>
    </div>
  );
}
