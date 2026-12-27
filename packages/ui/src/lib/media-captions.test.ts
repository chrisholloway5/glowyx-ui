import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMediaStore } from "../hooks/use-media-state.js";
import { captionsOf } from "./media-captions.js";

class Track extends EventTarget {
  mode = "disabled";
  constructor(
    readonly language: string,
    readonly label = language,
    readonly kind = "captions",
  ) {
    super();
  }
}

/** jsdom has no tracks. */
function film(...tracks: Track[]) {
  const element = document.createElement("video");
  const list = Object.assign(new EventTarget(), {
    [Symbol.iterator]: () => tracks[Symbol.iterator](),
  });
  Object.defineProperty(element, "textTracks", { value: list });
  const store = captionsOf(createMediaStore());
  return {
    element,
    store,
    tell: (type = "change") => list.dispatchEvent(new Event(type)),
    modes: () => tracks.map(({ mode }) => mode),
    current: () => store.getState().current?.language ?? null,
  };
}

const look = { size: "md", backdrop: "text" } as const;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("captionsOf", () => {
  it("is one for each player", () => {
    const player = createMediaStore();
    expect(captionsOf(player)).toBe(captionsOf(player));
    expect(captionsOf(player)).not.toBe(captionsOf(createMediaStore()));
  });

  it("lists captions and subtitles only", () => {
    const { store, element } = film(
      new Track("en"),
      new Track("de", "Deutsch", "subtitles"),
      new Track("", "Places", "metadata"),
    );
    store.watch(element);
    expect(store.getState().tracks.map(({ language }) => language)).toEqual(["en", "de"]);
  });

  it("leaves the words to the browser until the page draws them, and after", () => {
    const { store, element, modes } = film(new Track("en"), new Track("de"));
    store.watch(element);
    const [english = null] = store.getState().tracks;
    store.choose(english);
    expect(modes()).toEqual(["showing", "disabled"]);
    const stop = store.draw(look);
    expect(modes()).toEqual(["hidden", "disabled"]);
    expect(store.getState()).toMatchObject({ current: english, drawn: true, look });
    stop();
    expect(modes()).toEqual(["showing", "disabled"]);
  });

  it("takes over a track that the browser turns on", () => {
    const track = new Track("en");
    const { store, element, tell, modes, current } = film(track);
    store.watch(element);
    store.draw(look);
    expect(current()).toBeNull();
    track.mode = "showing";
    tell();
    expect(modes()).toEqual(["hidden"]);
    expect(current()).toBe("en");
  });

  describe("the track that is marked as the default", () => {
    /** As WebKit has it: the mark is there, and the browser does nothing about it. */
    function marked(...tracks: Track[]) {
      const all = film(...tracks);
      const element = document.createElement("track");
      element.default = true;
      Object.defineProperty(element, "track", { value: tracks[1] });
      all.element.append(element);
      const loaded = () => all.element.dispatchEvent(new Event("loadedmetadata"));
      return { ...all, loaded };
    }
    const both = () => [new Track("en"), new Track("de")] as const;

    it("is turned on when the browser left all of them off", () => {
      const { store, element, modes, loaded } = marked(...both());
      store.watch(element);
      store.draw(look);
      expect(modes()).toEqual(["disabled", "disabled"]);
      loaded();
      expect(modes()).toEqual(["disabled", "hidden"]);
      expect(store.getState().chosen).toBeNull();
    });

    it("stays off when another is on, and when somebody chose none", () => {
      const [english, german] = both();
      const other = marked(english, german);
      english.mode = "showing";
      other.store.watch(other.element);
      other.loaded();
      expect(other.modes()).toEqual(["showing", "disabled"]);

      const none = marked(...both());
      none.store.watch(none.element);
      none.store.restore({ language: null });
      none.loaded();
      expect(none.modes()).toEqual(["disabled", "disabled"]);
    });

    it("isn't turned on again after a script turned it off", () => {
      const [english, german] = both();
      const { store, element, modes, loaded, tell } = marked(english, german);
      store.watch(element);
      loaded();
      expect(modes()).toEqual(["disabled", "showing"]);
      german.mode = "disabled";
      tell();
      loaded();
      expect(modes()).toEqual(["disabled", "disabled"]);
    });
  });

  it("gives the words to the system in the video's own full screen", () => {
    const { store, element, modes } = film(new Track("en"));
    store.watch(element);
    store.draw(look);
    store.toggle();
    Object.assign(element, { webkitDisplayingFullscreen: true });
    element.dispatchEvent(new Event("webkitbeginfullscreen"));
    expect(modes()).toEqual(["showing"]);
    expect(store.getState().drawn).toBe(false);
    Object.assign(element, { webkitDisplayingFullscreen: false });
    element.dispatchEvent(new Event("webkitendfullscreen"));
    expect(modes()).toEqual(["hidden"]);
  });

  it("holds an earlier choice against the browser's own, but not against a later one", () => {
    const [english, german] = [new Track("en"), new Track("de")];
    const { store, element, tell, modes } = film(english, german);
    store.watch(element);
    store.draw(look);
    store.restore({ language: null });
    // The file's default.
    english.mode = "showing";
    tell();
    expect(modes()).toEqual(["disabled", "disabled"]);
    vi.advanceTimersByTime(2000);
    // A script of the app's.
    german.mode = "showing";
    tell();
    expect(modes()).toEqual(["disabled", "hidden"]);
  });

  it("turns off the default that it had taken over when an earlier choice comes later", () => {
    const [english, german] = [new Track("en"), new Track("de")];
    english.mode = "showing";
    const { store, element, tell, modes, current } = film(english, german);
    store.watch(element);
    store.draw(look);
    expect(modes()).toEqual(["hidden", "disabled"]);
    store.restore({ language: "de" });
    expect(modes()).toEqual(["disabled", "hidden"]);
    vi.advanceTimersByTime(2000);
    tell();
    expect(current()).toBe("de");
  });

  it("leaves a track alone that a script reads", () => {
    const [english, german] = [new Track("en"), new Track("de")];
    const { store, element, tell, modes, current } = film(english, german);
    store.watch(element);
    store.draw(look);
    store.choose(store.getState().tracks[1] ?? null);
    vi.advanceTimersByTime(2000);
    english.mode = "hidden";
    tell();
    expect(current()).toBe("de");
    expect(modes()).toEqual(["hidden", "hidden"]);
  });

  it("finds the chosen language again in the next recording", () => {
    const { store, element, current } = film(new Track("en"), new Track("de"));
    const stop = store.watch(element);
    store.choose(store.getState().tracks[1] ?? null);
    vi.advanceTimersByTime(2000);
    stop();
    expect(store.getState().tracks).toEqual([]);
    const next = film(new Track("fr"), new Track("de"));
    store.watch(next.element);
    expect(current()).toBe("de");
  });

  it("turns on again what was on last", () => {
    const { store, element, current } = film(new Track("en"), new Track("de"));
    store.watch(element);
    store.choose(store.getState().tracks[1] ?? null);
    store.toggle();
    expect(current()).toBeNull();
    store.toggle();
    expect(current()).toBe("de");
  });

  it("begins with the reader's own language", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("de-AT");
    const { store, element, current } = film(new Track("en"), new Track("de"));
    store.watch(element);
    store.toggle();
    expect(current()).toBe("de");
    vi.restoreAllMocks();
  });

  it("tells its listeners only when something has changed", () => {
    const { store, element, tell } = film(new Track("en"));
    store.watch(element);
    const heard = vi.fn();
    store.subscribe(heard);
    tell();
    expect(heard).not.toHaveBeenCalled();
    store.toggle();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
