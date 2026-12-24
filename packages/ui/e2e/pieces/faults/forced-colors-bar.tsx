/** A bar that is a background and nothing else: forced colours paint over it. */
export default function ForcedColorsBar() {
  return (
    <div role="progressbar" aria-label="Upload" aria-valuenow={40} className="h-4 w-60 border">
      <div className="h-full w-24 bg-primary" />
    </div>
  );
}
