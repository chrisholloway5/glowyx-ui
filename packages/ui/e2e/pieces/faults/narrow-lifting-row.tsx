/** The row lifts under the mouse. On a phone the list hides all of its price. */
export default function NarrowLiftingRow() {
  return (
    <ul className="w-full overflow-hidden border">
      <li className="flex transition hover:-translate-y-0.5">
        <span className="w-80 shrink-0">Walnut desk</span>
        <span>€420</span>
      </li>
    </ul>
  );
}
