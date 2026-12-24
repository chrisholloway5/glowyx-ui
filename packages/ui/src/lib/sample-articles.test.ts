import { describe, expect, it } from "vitest";
import { neighbours, readingMinutes, relatedArticles, sortArticles } from "./article-data.js";
import { sampleArticles, sampleAuthors, sampleTopics } from "./sample-articles.js";

const by = (id: string) => sampleArticles.filter(({ authors }) => authors.some((a) => a.id === id));

describe("sampleArticles", () => {
  it("holds twelve, each with its own id, dates that can be read, and the newest first", () => {
    expect(sampleArticles).toHaveLength(12);
    expect(new Set(sampleArticles.map(({ id }) => id)).size).toBe(12);
    expect(sortArticles(sampleArticles)).toEqual(sampleArticles);
    for (const { published, updated = published } of sampleArticles) {
      expect(updated >= published).toBe(true);
    }
  });

  it("has what templates have to stand", () => {
    const lengths = sampleArticles.map(({ title }) => title.split(" ").length);
    expect(Math.min(...lengths)).toBe(3);
    expect(lengths.filter((length) => length > 15)).toHaveLength(2);
    expect(sampleArticles.filter(({ scene }) => !scene)).toHaveLength(1);
    expect(sampleArticles.filter(({ words }) => !words).map(({ kind }) => kind)).toEqual([
      "sound",
      "film",
    ]);
    expect(sampleArticles.some(({ authors }) => authors.length > 1)).toBe(true);
    expect(sampleArticles.filter(({ featured }) => featured)).toHaveLength(1);
  });

  it("uses every topic and author", () => {
    for (const { id } of Object.values(sampleTopics)) {
      expect(sampleArticles.some(({ topics }) => topics.some((topic) => topic.id === id))).toBe(
        true,
      );
    }
    expect(Object.keys(sampleAuthors).map((id) => by(id).length)).toEqual([9, 1, 3]);
  });

  it("gives the boat story its time and its neighbours", () => {
    const story = sampleArticles.find(({ id }) => id === "thirty-years");
    if (!story) throw new Error("the story is missing");
    expect(readingMinutes(story.words ?? 0)).toBe(9);
    expect(relatedArticles(story, sampleArticles).every(({ series }) => series)).toBe(true);
    expect(neighbours(story, sampleArticles).next?.id).toBe("forty-coats-of-paint");
  });
});
