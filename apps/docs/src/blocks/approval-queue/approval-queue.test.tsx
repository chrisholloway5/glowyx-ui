// @vitest-environment jsdom
import { describe, it } from "vitest";

describe("ApprovalQueue", () => {
  it.todo("opens the first, and the one that is pressed in the list, and says so in the address");
  it.todo("sends a decision once, after the time for Undo, and not before");
  it.todo("takes it back with Undo, and then sends nothing");
  it.todo("sends at once at the next decision, when the page is hidden or left, once each");
  it.todo("moves the focus to the next heading and says how many are left");
  it.todo("doesn't react for 400 ms after the next one has taken its place");
  it.todo("says who decided meanwhile, goes on, and keeps the focus on the page");
  it.todo("sends nothing for a decision whose thing a colleague decided meanwhile");
  it.todo("brings back what the server refused, with why, and only those");
  it.todo("lets a late answer touch nothing but what it was about");
  it.todo("approves several at once, only those that break no rule, with count and sum");
  it.todo("puts skipped ones at the end");
  it.todo("loads the open one and the next, and lets nobody decide before it is there");
  it.todo("takes A, R and S only when switched on, and never from a field or a held key");
  it.todo("says that nothing waits");
});
