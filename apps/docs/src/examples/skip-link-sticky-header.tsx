import { SkipLink } from "glowyx-ui";

export default function SkipLinkStickyHeader() {
  return (
    // contain-layout keeps the link in this small page. On a real one it needs nothing around it.
    <div className="contain-layout w-full max-w-xl overflow-hidden rounded-lg border border-border text-sm">
      <SkipLink href="#timetable">Skip to the timetable</SkipLink>
      {/* On a real page the page itself scrolls, and scroll-pt-12 goes on the html element. */}
      <div className="h-72 scroll-pt-12 overflow-y-auto">
        <nav
          aria-label="Ferry"
          className="sticky top-0 flex h-12 items-center gap-5 border-border border-b bg-background px-5"
        >
          <a href="#routes">Routes</a>
          <a href="#fares">Fares</a>
        </nav>
        <p className="bg-muted px-5 py-10 text-muted-foreground">
          Winter hours from 1 November. Click here, press Shift and Tab until the link shows, then
          Enter: the heading stops below the bar, not under it.
        </p>
        <div id="timetable" className="grid gap-2 px-5 pt-5 pb-40">
          <h3 className="font-semibold text-lg">Harbour to island</h3>
          <p>Every day at 08:15, 12:30 and 17:45. The crossing takes 40 minutes.</p>
          <p>
            Bicycles are free. For a car,{" "}
            <a href="#book" className="underline underline-offset-4">
              book a place
            </a>{" "}
            the day before.
          </p>
        </div>
      </div>
    </div>
  );
}
