/** Takes the browser's outline away and puts nothing in its place, but for a see-through ring. */
export default function FocusHidden() {
  return (
    <button
      type="button"
      className="outline-none focus-visible:ring-2 focus-visible:ring-transparent"
    >
      Where am I?
    </button>
  );
}
