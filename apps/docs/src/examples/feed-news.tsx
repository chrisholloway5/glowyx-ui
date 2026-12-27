"use client";

import { Feed, FeedItem } from "glowyx-ui";
import { useState } from "react";

const places = ["Harbour", "Old town", "Mill bridge", "Lighthouse"];
const news = [
  ["The night ferry sails again", "From the first of May it leaves at a quarter past nine."],
  ["A new roof for the library", "The reading room stays open while the work goes on."],
  ["Swimmers find a brass bell", "It hung on the pilot boat until the winter of 1931."],
  ["The market moves indoors", "Eleven stalls have a place in the tram depot until spring."],
  [
    "Two storks on the town hall",
    "They came a week early, and the clock has been stopped for them.",
  ],
] as const;

/** Stands for your server. */
async function fetchNews(from: number) {
  await new Promise((done) => setTimeout(done, 900));
  return Array.from({ length: Math.min(5, 20 - from) }, (_, i) => makeStory(from + i));
}
function makeStory(at: number) {
  const [title, text] = news[at % news.length] ?? news[0];
  return { id: `story-${at}`, title, text, place: places[at % places.length], hours: at + 1 };
}

export default function FeedNews() {
  const [stories, setStories] = useState(() => [0, 1, 2, 3].map(makeStory));
  return (
    <Feed
      label="News"
      separation="lines"
      items={stories}
      getKey={(story) => story.id}
      hasMore={stories.length < 20}
      total={20}
      auto={1}
      onLoadMore={async () => {
        const more = await fetchNews(stories.length);
        setStories((stories) => [...stories, ...more]);
      }}
      className="max-w-lg"
    >
      {({ id, title, text, place, hours }) => (
        <FeedItem labelledBy={`${id}-title`} describedBy={`${id}-text`}>
          <p className="text-muted-foreground text-sm">
            {place}, {hours} h ago
          </p>
          <h3 id={`${id}-title`} className="mt-1 font-semibold text-lg">
            <a href={`#${id}`} className="hover:underline">
              {title}
            </a>
          </h3>
          <p id={`${id}-text`} className="mt-1 text-muted-foreground">
            {text}
          </p>
        </FeedItem>
      )}
    </Feed>
  );
}
