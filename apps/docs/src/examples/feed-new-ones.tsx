"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  Card,
  CardContent,
  Feed,
  FeedItem,
  ScrollBox,
} from "glowyx-ui";
import { useRef, useState } from "react";

const people = ["Mira Halvorsen", "Tomás Rivera", "Yuki Tanabe", "Amara Diallo"];
const words = [
  "The nets are mended. Who has the key to the boathouse?",
  "Fog until ten, then the best light of the week.",
  "Three more names for the crew list, so we are eleven.",
  "The new sail has come. It is redder than in the picture.",
];
const makePost = (at: number) => ({
  id: `post-${at}`,
  by: people[at % 4] ?? "",
  text: words[at % 4],
});

export default function FeedNewOnes() {
  const [posts, setPosts] = useState(() => [5, 4, 3, 2, 1, 0].map(makePost));
  const [waiting, setWaiting] = useState<typeof posts>([]);
  const next = useRef(6);
  const send = () => {
    // Yours come from your server, over a socket or by asking now and then.
    const post = makePost(next.current++);
    setWaiting((waiting) => [post, ...waiting]);
  };
  return (
    <div className="grid w-full max-w-md gap-3">
      <Button variant="outline" size="sm" onClick={send} className="justify-self-center">
        Let somebody write
      </Button>
      <ScrollBox axis="y" label="Posts" className="h-96 rounded-lg border border-border p-5">
        <Feed
          label="Posts of the crew"
          items={posts}
          getKey={(post) => post.id}
          newCount={waiting.length}
          onShowNew={() => {
            setPosts([...waiting, ...posts]);
            setWaiting([]);
          }}
        >
          {({ id, by, text }) => (
            <FeedItem labelledBy={`${id}-by`} describedBy={`${id}-text`}>
              <Card>
                <CardContent className="flex gap-3">
                  <Avatar size="sm">
                    <AvatarFallback>{by.slice(0, 1)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h3 id={`${id}-by`} className="font-semibold text-sm">
                      {by}
                    </h3>
                    <p id={`${id}-text`} className="mt-1 text-sm">
                      {text}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </FeedItem>
          )}
        </Feed>
      </ScrollBox>
    </div>
  );
}
