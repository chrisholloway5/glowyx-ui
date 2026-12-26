"use client";

import { PullToRefresh } from "glowyx-ui";
import { useState } from "react";

const news = [
  "The library opens an hour later on Monday.",
  "New in the shop: rye bread, on Fridays only.",
  "The footpath by the river is dry again.",
  "Choir practice moves to the small hall.",
  "Somebody found a red umbrella at the station.",
  "The school garden gives away tomato plants.",
];

export default function PullToRefreshFeed() {
  const [count, setCount] = useState(3);

  // Stands for your own request.
  async function fetchNews() {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setCount((count) => Math.min(news.length, count + 1));
  }

  return (
    <PullToRefresh
      onRefresh={fetchNews}
      header={<h3 className="font-semibold">Village news</h3>}
      className="w-full max-w-md"
    >
      <ul className="divide-y divide-border">
        {news
          .slice(0, count)
          .reverse()
          .map((text) => (
            <li key={text} className="py-3 text-sm">
              {text}
            </li>
          ))}
      </ul>
    </PullToRefresh>
  );
}
