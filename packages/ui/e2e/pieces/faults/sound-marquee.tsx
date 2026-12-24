const words = ["React", "Svelte", "Angular", "Vue", "Solid", "Preact", "Lit", "Qwik"];

const Row = ({ copy = false }) => (
  <ul
    aria-hidden={copy || undefined}
    className={`flex shrink-0 animate-[sound-marquee_10s_linear_infinite] gap-6 pe-6 motion-reduce:shrink motion-reduce:animate-none motion-reduce:flex-wrap rtl:[animation-direction:reverse] ${copy ? "motion-reduce:hidden" : ""}`}
  >
    {words.map((word) => (
      <li key={word}>{word}</li>
    ))}
  </ul>
);

/** Words that run past. They stand still, all of them, for people who ask for that. */
export default function SoundMarquee() {
  return (
    <div className="flex w-full overflow-hidden">
      <style>{"@keyframes sound-marquee{to{transform:translateX(-100%)}}"}</style>
      <Row />
      <Row copy />
    </div>
  );
}
