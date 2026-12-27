import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "product-reviews",
  title: "Product Reviews",
  description: "What buyers say: the spread of stars, their pictures, filters and the reviews.",
  category: "shop-templates",
  family: "product-pages",
  keywords: ["ratings", "customer reviews", "stars", "testimonials", "feedback", "review photos"],
  makeItYours: [
    {
      text: "`distribution` has the stars of everybody, `reviews` those who also wrote something, and a line says how many of them did. Stars, topics and sizes narrow the reviews in the browser, which goes well with some hundreds, and the number beside a topic is what a press on it leaves. With more of them, hand in the most helpful ones.",
      code: "<ProductReviews distribution={product.distribution} reviews={reviews} />",
    },
    {
      text: "`source` says where the reviews are from and what is left out, and `removed` how many that were. In the EU a shop has to say whether and how it checks that they come from buyers. Write what is true for yours.",
      code: '<ProductReviews\n  source="Only people who bought it here can write."\n  removed={0}\n  write={{ label: "Write a review", href: "/account/orders" }}\n/>',
    },
    {
      text: "With `onVote` each review asks whether it helped. Hand in a server action, or a function of a client component. Without it nobody is asked, and the number stands there as text.",
    },
    {
      text: '`look="band"` sets the numbers in a band above, and the reviews as cards in two columns.',
      code: '<ProductReviews look="band" />',
    },
  ],
  accessibility:
    "A region named by its title. The rows of stars are buttons that say their number of stars, their share and their count, and which of them is pressed. How many reviews are left is said after each choice. Each review is an article with a name, in its own language. The pictures open in large with the review beside them, and the focus goes back to the picture.",
} as const satisfies Item;
