/** The slides that wait can't be reached, and screen readers don't read them. The next one peeps in. */
export default function SoundCarousel() {
  return (
    <section aria-label="Stories" className="w-60 overflow-hidden">
      <div className="flex">
        {["First story", "The second story", "Third story"].map((story, at) => (
          <div
            key={story}
            // React 18 and 19 don't agree on how to write this one as a prop.
            ref={(slide) => {
              slide?.toggleAttribute("inert", at > 0);
            }}
            aria-hidden={at > 0}
            className="w-52 shrink-0"
          >
            {story}
          </div>
        ))}
      </div>
    </section>
  );
}
