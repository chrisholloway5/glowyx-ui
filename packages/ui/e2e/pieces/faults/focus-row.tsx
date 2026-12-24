/** Two rows of the same classes. The chosen one takes the ring away from the button in it. */
export default function FocusRow() {
  return (
    <ul>
      {["Monday", "Tuesday"].map((day, at) => (
        <li key={day} data-chosen={at === 1 || undefined} className="group p-2">
          <button
            type="button"
            className="p-2 focus-visible:outline-2 focus-visible:outline-ring group-data-chosen:outline-none"
          >
            {day}
          </button>
        </li>
      ))}
    </ul>
  );
}
