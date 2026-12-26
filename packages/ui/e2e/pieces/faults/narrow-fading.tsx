/** The first lines of a letter fade out, and nothing says where the rest of it is. */
export default function NarrowFading() {
  return (
    <article className="w-64">
      <div className="h-10 overflow-clip">
        <div className="[mask-image:linear-gradient(to_bottom,#000_1rem,transparent_3rem)]">
          <p>The boat is out of the water.</p>
          <p>Two planks are new.</p>
          <p>The paint comes next week, if the rain lets us.</p>
        </div>
      </div>
      <p>From Ruth</p>
    </article>
  );
}
