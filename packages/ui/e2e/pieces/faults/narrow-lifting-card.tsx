/** The card lifts under the mouse. On a phone the section hides the end of its lines. */
export default function NarrowLiftingCard() {
  return (
    <section className="w-full overflow-hidden">
      <article className="w-[26rem] border p-4 transition-transform hover:-translate-y-1">
        <h3>Team plan</h3>
        <p>Everything in Starter, and shared folders, roles and a history of ninety days.</p>
      </article>
    </section>
  );
}
