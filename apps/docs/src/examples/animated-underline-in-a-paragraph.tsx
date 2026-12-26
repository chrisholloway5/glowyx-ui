import { AnimatedUnderline } from "glowyx-ui";

export default function AnimatedUnderlineInAParagraph() {
  return (
    <p className="max-w-md text-lg leading-8">
      The ferry takes bicycles from April on. In winter there is{" "}
      <AnimatedUnderline
        variant="retreat"
        className="text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        render={<a href="#timetable" />}
      >
        a bus around the lake that waits for the last boat
      </AnimatedUnderline>
      , and the driver knows everybody by name. If you miss both,{" "}
      <AnimatedUnderline
        variant="lift"
        className="text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        render={<a href="#rooms" />}
      >
        Maren rents two rooms
      </AnimatedUnderline>{" "}
      above the shop.
    </p>
  );
}
