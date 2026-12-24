import { useRemembered } from "glowyx-ui";

/** A panel that glides when its width changes, but not while the stored one takes its place. */
export function Panel() {
  const { value, setValue, forget, known } = useRemembered("e2e-panel", { defaultValue: 200 });
  return (
    <>
      <style>{".panel{transition:width 2s}[data-restoring] .panel{transition:none}"}</style>
      <section aria-label="Panel" className="panel" style={{ width: value }}>
        {known ? "Known" : "Not yet"}
      </section>
      <button type="button" onClick={() => setValue((last) => last + 100)}>
        Wider
      </button>
      <button type="button" onClick={forget}>
        Forget
      </button>
    </>
  );
}
