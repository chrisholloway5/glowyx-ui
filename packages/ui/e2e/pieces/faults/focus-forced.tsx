/** Its ring is a shadow and nothing else, which forced colours don't draw. */
export default function FocusForced() {
  return (
    <button
      type="button"
      className="m-4 p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Only a shadow
    </button>
  );
}
