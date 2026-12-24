import { Sidenote, SidenoteArea } from "glowyx-ui";

export default function SidenoteBasic() {
  return (
    <SidenoteArea className="space-y-4 leading-7" render={<article />}>
      <p>
        The harbour at Vessby closes its gate at high water
        <Sidenote>
          About twice a day. The times move on by fifty minutes from one day to the next.
        </Sidenote>{" "}
        and opens it an hour later. Whoever is late waits outside, by the red buoy.
        <Sidenote>It was green until 1974, and older charts still show it so.</Sidenote> Nobody
        minds much: there is a stove in the waiting hut, and somebody always has coffee.
      </p>
      <p>
        The gate itself is oak, and older than the harbour office. It came from the canal, where it
        had held back a lock for sixty years. Two people can close it by hand, and on the first
        Sunday in May they do.
        <Sidenote>
          The motor has a day off then. It takes them eleven minutes, and the motor four.
        </Sidenote>
      </p>
      <p>
        In winter the gate stays shut from Friday to Monday. The boats lie so close that you can
        cross the harbour without getting your feet wet.
      </p>
    </SidenoteArea>
  );
}
