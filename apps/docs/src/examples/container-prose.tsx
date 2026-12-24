import { Container } from "glowyx-ui";

export default function ContainerProse() {
  return (
    <Container size="prose" className="space-y-4 leading-7" render={<article />}>
      <h3 className="font-semibold text-2xl">How a sourdough starter wakes up</h3>
      <p>
        Stir equal parts of flour and water and leave the jar on the counter. For two days nothing
        seems to happen. Then small bubbles rise along the glass, and the smell turns from wet paper
        to green apples.
      </p>
      <p>
        From now on, throw away half of it each morning and feed what is left. After a week it
        doubles within four hours of its breakfast. That is the moment to bake with it.
      </p>
    </Container>
  );
}
