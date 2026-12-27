import { describe, it } from "vitest";

describe("useLoad", () => {
  it.todo("shares one request between two parts with one key");
  it.todo("asks once or ends the first under StrictMode");
  it.todo("drops the answer of a key that has been left");
  it.todo("keeps the old value while the new one comes");
  it.todo("ends the request when the last part goes, and says nothing after");
  it.todo("fails, tries again and is right");
  it.todo("stops, and sets a value over a late answer");
  it.todo("loads again on focus and every so often");
  it.todo("does nothing on a server");
});
