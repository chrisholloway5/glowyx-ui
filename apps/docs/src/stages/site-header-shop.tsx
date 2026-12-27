import { Container } from "glowyx-ui";
import {
  SiteHeaderShop,
  type SiteHeaderShopProps,
} from "../blocks/site-header-shop/site-header-shop";

/** A page of the shop below the header: scrolling is what takes the departments away and brings them back. */
export default function InTheShop({
  cartCount = 2,
  path = "/c/bowls",
  ...props
}: SiteHeaderShopProps) {
  return (
    <>
      <SiteHeaderShop cartCount={cartCount} path={path} {...props} />
      <Container size="prose" className="py-12 md:py-16">
        {/* With classes of its own: those of Prose would be a tenth of this page's HTML. */}
        <article
          id="clay"
          className="text-pretty text-foreground leading-7 [&_h1]:font-bold [&_h1]:text-3xl [&_h2]:mt-10 [&_h2]:font-semibold [&_h2]:text-xl [&_p]:mt-4"
        >
          <h1>How to choose a bowl</h1>
          <p>
            Most people own too many bowls and use two of them. It is worth finding out what those
            two have in common before a third one joins them.
          </p>
          <h2>Hold it first</h2>
          <p>
            A bowl for soup is held as often as it stands. It should sit in one hand without a
            finger near the rim, and the foot should be wide enough to rest on three fingers. Ours
            weigh between 280 and 420 grams, and the weight is written beside each of them.
          </p>
          <p>
            If you can't hold it, compare it with one you like. Fill yours with water, pour the
            water into a jug, and look for the same number under the picture.
          </p>
          <h2>High or wide</h2>
          <p>
            What is high keeps food warm, and what is wide shows it. Porridge, broth and coffee with
            milk want the first. Salad, pasta and anything that somebody has arranged want the
            second. A bowl that is twice as wide as it is high does both quite well, which is why it
            is the one that is never in the cupboard.
          </p>
          <h2>The glaze</h2>
          <p>
            A matt glaze shows the marks of a spoon sooner than a shiny one. They are metal that the
            bowl has taken from the spoon, not scratches, and they go away with a little baking
            soda. The darker a glaze is, the less you see of them.
          </p>
          <p>
            All of ours go into the dishwasher and the microwave. The ones with a rim of bare clay
            get darker there over the years. We like that. If you don't, wash those by hand.
          </p>
          <h2>One or six</h2>
          <p>
            Buy one, eat from it for a week, and then buy the others. We make the same shapes in the
            same colours for at least five years, so there is no hurry. If one breaks after three,
            you will still find its brother here.
          </p>
          <p>
            And if it breaks in the first five through no fault of yours, tell us. We mend what can
            be mended, and send a new one where it can't.
          </p>
        </article>
      </Container>
    </>
  );
}
