import { Prose } from "glowyx-ui";

export default function ProseBasic() {
  return (
    <Prose>
      <h2>Planting garlic</h2>
      <p>
        Garlic wants a cold winter behind it. Put the cloves into the ground{" "}
        <strong>before the first hard frost</strong>, and leave them alone until the leaves turn
        yellow in summer.
      </p>
      <h3>What you need</h3>
      <ul>
        <li>One head for every ten plants</li>
        <li>A bed that gets six hours of sun</li>
        <li>Straw, a hand deep</li>
      </ul>
      <blockquote>
        <p>Plant on the shortest day, harvest on the longest.</p>
      </blockquote>
      <p>
        Not every kind keeps until spring. <a href="#kinds">Compare the kinds</a> before you buy.
      </p>
    </Prose>
  );
}
