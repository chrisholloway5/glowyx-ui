import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

/** Which one stands large on top, by its `id`, and its picture. */
export const featured: { id: string; picture?: ReactNode; description?: string } | null = {
  id: "lanterns",
  picture: (
    <SamplePicture scene="harbour" light="dusk" label="Boats at the quay in the last light" />
  ),
  description:
    "Four hundred paper lights go down the river at dusk. Bring one, or fold one with us from three o’clock.",
};
