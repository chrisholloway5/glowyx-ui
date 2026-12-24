/**
 * The focus stays in the field, which names the chosen line and shows its own focus. Then a button
 * whose popup is open, as somebody would draw it for a picture: the focus is in the popup.
 */
export default function SoundCommand() {
  return (
    <div className="flex flex-col items-start gap-4">
      <input
        role="combobox"
        aria-label="Go to"
        aria-expanded="true"
        aria-controls="sound-command-pages"
        aria-activedescendant="sound-command-orders"
        className="border border-input p-2 focus-visible:outline-2 focus-visible:outline-ring"
      />
      <div id="sound-command-pages" role="listbox" aria-label="Pages">
        <div
          id="sound-command-orders"
          role="option"
          aria-selected="true"
          tabIndex={-1}
          className="p-2 outline-hidden"
        >
          Orders
        </div>
        <div role="option" aria-selected="false" tabIndex={-1} className="p-2 outline-hidden">
          Customers
        </div>
      </div>
      <button
        type="button"
        tabIndex={-1}
        aria-haspopup="dialog"
        aria-expanded="true"
        data-popup-open=""
        className="border border-input p-2 outline-hidden"
      >
        Choose a day
      </button>
    </div>
  );
}
