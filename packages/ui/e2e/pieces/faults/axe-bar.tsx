/** A clear bar whose light words stand on nothing but the light page that scrolls beneath it. */
export default function AxeBar() {
  return (
    <div className="relative h-60 w-72 overflow-clip border">
      <p className="absolute inset-x-0 top-0 z-10 p-4 text-border">Hotel Falkenau</p>
      <section
        aria-label="The page"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and has nothing else for Tab.
        tabIndex={0}
        className="h-full overflow-y-auto bg-background"
      >
        <p className="h-96 px-4 pt-20">Open from Easter until the first snow closes the road.</p>
      </section>
    </div>
  );
}
