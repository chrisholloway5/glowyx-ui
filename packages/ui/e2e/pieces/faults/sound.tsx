import { Badge, Button, Slider } from "glowyx-ui";

/** Nothing is wrong with this one, so no check may say so. Its long words end in an ellipsis on purpose. */
export default function Sound() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p className="truncate">
        A long line that doesn't fit on a phone and says so with an ellipsis
      </p>
      <div className="flex gap-2">
        <Button className="px-6">Save</Button>
        <Badge>New</Badge>
        <a className="underline" href="/more">
          More
        </a>
      </div>
      <Slider aria-label="Volume" defaultValue={40} />
      <span className="sr-only">Only read out</span>
      {/* For robots that fill in every field. No key and no screen reader gets there. */}
      <span aria-hidden="true" className="sr-only">
        <input tabIndex={-1} />
      </span>
    </div>
  );
}
