import { AnimatedUnderline } from "glowyx-ui";

const variants = [
  ["draw", "Grows from the start"],
  ["center", "Grows from the middle"],
  ["through", "In here, out there"],
  ["retreat", "Leaves and comes back"],
  ["lift", "Gets thicker"],
  ["wave", "Swims up"],
  ["fill", "Rises to a background"],
] as const;

export default function AnimatedUnderlineAll() {
  return (
    <ul className="grid gap-x-12 gap-y-6 text-xl sm:grid-cols-2">
      {variants.map(([variant, words]) => (
        <li key={variant}>
          <AnimatedUnderline
            variant={variant}
            thickness="medium"
            className="focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            render={<a href={`#${variant}`} />}
          >
            {words}
          </AnimatedUnderline>
        </li>
      ))}
    </ul>
  );
}
