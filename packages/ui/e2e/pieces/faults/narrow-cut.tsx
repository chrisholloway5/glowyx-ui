/** The page doesn't scroll sideways, but only because the box hides the end of its words. */
export default function NarrowCut() {
  return (
    <div className="w-40 overflow-hidden whitespace-nowrap">Words that nobody gets to read</div>
  );
}
