/** A clear bar over a page that scrolls beneath it. Its light words stand on the page's dark picture. */
export default function SoundBar() {
  return (
    <div className="relative h-60 w-72 overflow-clip border">
      <p className="absolute inset-x-0 top-0 z-10 p-4 text-white">Hotel Falkenau</p>
      <section
        aria-label="The page"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and has nothing else for Tab.
        tabIndex={0}
        className="h-full overflow-y-auto bg-background"
      >
        <div className="h-40 bg-[linear-gradient(#141c33,#3c3a63)]" />
        <p className="h-60 p-4">Open from Easter until the first snow closes the road.</p>
      </section>
    </div>
  );
}
