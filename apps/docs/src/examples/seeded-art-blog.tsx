import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  LinkArea,
  LinkOverlay,
  SeededArt,
} from "glowyx-ui";

const posts = [
  {
    slug: "sourdough-in-winter",
    title: "What a sourdough starter needs in winter",
    summary: "A cold kitchen slows it down. Three ways to keep it warm.",
    minutes: 6,
  },
  {
    slug: "one-pan",
    title: "Cooking for four with one pan",
    summary: "The order matters more than the recipe.",
    minutes: 4,
  },
  {
    slug: "sharp-knives",
    title: "How to keep a knife sharp",
    summary: "Ten strokes a week, and never the dishwasher.",
    minutes: 5,
  },
];

export default function SeededArtBlog() {
  return (
    <div className="@container w-full">
      <ul className="grid @2xl:grid-cols-3 @md:grid-cols-2 gap-4">
        {posts.map((post) => (
          <LinkArea
            key={post.slug}
            lift
            render={<Card render={<li />} />}
            className="overflow-hidden pt-0"
          >
            <SeededArt seed={post.slug} />
            <CardHeader>
              <h3 className="font-semibold leading-snug">
                <LinkOverlay href={`#${post.slug}`} variant="quiet" tone="default">
                  {post.title}
                </LinkOverlay>
              </h3>
              <CardDescription>{post.summary}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto text-muted-foreground text-sm">
              {post.minutes} minutes
            </CardContent>
          </LinkArea>
        ))}
      </ul>
    </div>
  );
}
