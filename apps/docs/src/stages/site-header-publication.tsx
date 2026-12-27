import { Container, Prose } from "glowyx-ui";
import {
  SiteHeaderPublication,
  type SiteHeaderPublicationProps,
} from "../blocks/site-header-publication/site-header-publication";

/** A page to read below the header: scrolling is what brings the slim bar. */
export default function Reading(props: SiteHeaderPublicationProps) {
  return (
    <>
      <SiteHeaderPublication {...props} />
      <Container size="prose" className="py-12 md:py-16">
        <article id="ferry">
          <Prose>
            <h1>The ferry will stop here again, on Sundays</h1>
            <p>
              From 5 July the ferry to Lower Quay will call at Varrowby once more. It comes on
              Sundays only, at ten past nine and at twenty to six, and it ties up on the wrong side
              of the harbour.
            </p>
            <p>
              It last stopped here in December 2019, on the day before the highest water that
              anybody remembers. The water took the landing stage, and the stage took the timetable
              with it. For six years people have driven round the bay, which is forty minutes, or
              stayed at home, which many of them came to prefer.
            </p>
            <h2>Why the wrong side</h2>
            <p>
              The old steps on the west quay are sound. We went down them on Friday with a lamp and
              a man who knows about steps. But the west quay belongs to the harbour, and the road
              that leads to it belongs to the county, and between the two lie eleven metres that
              belong to nobody. Nobody has to pay for them, so nobody has mended them.
            </p>
            <p>
              On the east quay all of it belongs to the harbour. There is no shelter there, no light
              and no bench. There is a crane, until August.
            </p>
            <h2>What it costs</h2>
            <p>
              A ticket is 4 pounds and 20 pence, one way, and a bicycle travels for nothing. The two
              stops cost the harbour 9,000 pounds a year. The council will look at the numbers in
              October and wants to see thirty people on each boat. On its last Sunday there were
              eleven, and one of them had a goat.
            </p>
            <p>
              The skipper is the same one. She says the boat knows the way, and that she herself
              will need a week.
            </p>
            <h2>What we don't know yet</h2>
            <p>
              Whether it will run in winter. Whether the bus will wait for it. Who puts up the
              bench: the harbour says the council, and the council says it had understood that there
              was one. We will ask again on Thursday, and write down here what they tell us.
            </p>
          </Prose>
        </article>
      </Container>
    </>
  );
}
