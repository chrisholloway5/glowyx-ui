import { Sidenote, SidenoteArea } from "glowyx-ui";

export default function SidenoteNarrow() {
  return (
    <SidenoteArea containerClassName="max-w-80" className="space-y-4 leading-7">
      <p>
        The night train stops at Alder Halt on request
        <Sidenote defaultOpen>Tell the guard, or press the button on the platform.</Sidenote> and
        only from May to September. There is no shop, but there is a tap with good water.
        <Sidenote>Behind the shed, on the left.</Sidenote>
      </p>
      <p>
        The path to the hut begins at the crossing.
        <Sidenote mark="none">Four kilometres, and steep at the end.</Sidenote> Take a lamp.
      </p>
    </SidenoteArea>
  );
}
