/** Its ring has the page's own colour. */
export default function FocusSameColour() {
  return (
    <button
      type="button"
      className="p-2 outline-none focus-visible:ring-2 focus-visible:ring-background"
    >
      White on white
    </button>
  );
}
