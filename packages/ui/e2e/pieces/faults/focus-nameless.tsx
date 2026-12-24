/** A button that a screen reader calls "button". */
export default function FocusNameless() {
  return (
    <button type="button" className="p-4">
      <svg aria-hidden="true" viewBox="0 0 10 10" className="size-4">
        <path d="M0 0h10v10z" />
      </svg>
    </button>
  );
}
