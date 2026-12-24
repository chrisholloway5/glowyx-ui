/** The thumb stays, but nothing shows what it runs in. */
export default function ForcedColorsTrack() {
  return (
    <button type="button" role="switch" aria-checked="false" aria-label="Alerts">
      <span className="flex w-10 rounded-full bg-input p-0.5">
        <span className="size-5 rounded-full border bg-background" />
      </span>
    </button>
  );
}
