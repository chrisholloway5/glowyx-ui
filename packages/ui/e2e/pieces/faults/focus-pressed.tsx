const toggle =
  "m-2 border p-2 focus-visible:bg-primary focus-visible:text-primary-foreground focus-visible:outline-hidden aria-pressed:bg-primary aria-pressed:text-primary-foreground";

/** Two toggles of the same classes. The pressed one looks all the time as it does with the focus. */
export default function FocusPressed() {
  return (
    <>
      <button type="button" aria-pressed={false} className={toggle}>
        Bold
      </button>
      <button type="button" aria-pressed className={toggle}>
        Italic
      </button>
    </>
  );
}
