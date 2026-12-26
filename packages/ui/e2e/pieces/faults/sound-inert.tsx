/** The film's place is beside what the box shows, and inert until somebody goes on to it. */
export default function SoundInert() {
  return (
    <section aria-label="Music box" className="w-60 overflow-clip">
      <div className="flex">
        <p className="w-60 shrink-0">The box, closed</p>
        <div ref={(el) => void el?.setAttribute("inert", "")} className="w-60 shrink-0">
          <video controls aria-label="The box, playing its tune" className="w-full">
            <track kind="captions" />
          </video>
        </div>
      </div>
    </section>
  );
}
