/** Far down a page, a field that shows nothing but its caret, which is no sign of focus while it is out. */
export default function FocusCaret() {
  return (
    <div className="pt-[1500px]">
      <textarea aria-label="Notes" className="h-24 border p-2 text-4xl outline-none" />
    </div>
  );
}
