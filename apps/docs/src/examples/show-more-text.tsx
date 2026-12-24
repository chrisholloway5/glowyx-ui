import { ShowMore } from "glowyx-ui";

export default function ShowMoreText() {
  return (
    <ShowMore lines={4} className="max-w-md text-sm leading-6">
      <p>
        We walked the coast path in the last week of September, from the lighthouse to the old
        harbour, and slept in the hut above the bay for three nights. The hut is simple: two rooms,
        a stove, water from the spring behind it. Bring matches, since the box on the shelf was
        damp, and a torch for the way down.
      </p>
      <p className="mt-3">
        The path is well marked except for the stretch behind the second headland, where a storm has
        taken part of the slope. There you have to climb up to the pasture and follow the wall. With
        a heavy pack that takes an hour, and it isn't a place for the dark.
      </p>
      <p className="mt-3">
        On the last day the ferry didn't run because of the swell, so leave yourself a day to spare.
        The village shop is open in the mornings and sells bread, cheese and very good plum cake.
      </p>
    </ShowMore>
  );
}
