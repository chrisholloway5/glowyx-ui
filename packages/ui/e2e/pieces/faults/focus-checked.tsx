const box =
  "m-2 focus-visible:outline-2 focus-visible:outline-ring checked:outline-none forced-colors:checked:outline-none";

/** Two boxes of the same classes, and no attribute tells them apart. The ticked one loses its ring. */
export default function FocusChecked() {
  return (
    <>
      <input type="checkbox" aria-label="Post" className={box} />
      <input type="checkbox" aria-label="Parcels" defaultChecked className={box} />
    </>
  );
}
