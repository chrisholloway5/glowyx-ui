/**
 * Which captions of a player are on, how they look, and who draws them.
 * Kept free of "use client", like all of lib.
 */
import type { MediaStore } from "../hooks/use-media-state.js";

export type CaptionsSize = "sm" | "md" | "lg";
export type CaptionsBackdrop = "text" | "solid";

export interface CaptionsLook {
  size: CaptionsSize;
  backdrop: CaptionsBackdrop;
}

/** What somebody chose. What isn't there was never touched. */
export interface CaptionsChoice {
  size?: CaptionsSize | undefined;
  backdrop?: CaptionsBackdrop | undefined;
  /** The language of the track, `null` for none. */
  language?: string | null | undefined;
  /** Tells two tracks of one language apart. */
  label?: string | undefined;
}

export interface CaptionsState {
  /** The tracks with captions or subtitles. */
  tracks: readonly TextTrack[];
  /** The one that is on. */
  current: TextTrack | null;
  /** Whether the page draws the words. Else the browser does, as in an iPhone's own full screen. */
  drawn: boolean;
  /** How they look, chosen or given. `null` while nothing in the page draws them. */
  look: CaptionsLook | null;
  /** The last choice that somebody made here, to be kept for the next visit. */
  chosen: CaptionsChoice | null;
}

export interface CaptionsStore {
  getState: () => CaptionsState;
  subscribe: (listener: () => void) => () => void;
  /** Follows the tracks of an element, for as long as somebody asks. Returns what ends it. */
  watch: (element: HTMLMediaElement | null) => () => void;
  /** Says that the page draws the words from now on. Returns what ends it. */
  draw: (look: CaptionsLook) => () => void;
  /** Turns a track on, or all of them off. */
  choose: (track: TextTrack | null) => void;
  /** Off, or on in the language that was on last. */
  toggle: () => void;
  setLook: (look: Partial<CaptionsLook>) => void;
  /** Takes up what was chosen on an earlier visit. */
  restore: (choice: CaptionsChoice) => void;
}

/** What Safari alone knows of a video. */
interface SafariVideo extends HTMLMediaElement {
  webkitDisplayingFullscreen?: boolean | undefined;
  webkitPresentationMode?: string | undefined;
}

/** Where the page can't draw over the picture: there the system shows the captions. */
function inOwnWindow(element: SafariVideo): boolean {
  const mode = element.webkitPresentationMode;
  return Boolean(element.webkitDisplayingFullscreen || (mode && mode !== "inline"));
}

const windowEvents = [
  "webkitbeginfullscreen",
  "webkitendfullscreen",
  "webkitpresentationmodechanged",
];

/**
 * How long after a new track or a new file the browser may turn on one by itself, in milliseconds.
 * What was chosen here wins over that, but not over what somebody or another script does later.
 */
const SETTLES = 1000;

const initial: CaptionsState = {
  tracks: [],
  current: null,
  drawn: false,
  look: null,
  chosen: null,
};

const describe = (track: TextTrack | null): CaptionsChoice =>
  track ? { language: track.language, label: track.label } : { language: null };

function createCaptions(): CaptionsStore {
  const listeners = new Set<() => void>();
  const looks: CaptionsLook[] = [];
  let element: HTMLMediaElement | null = null;
  let watchers = 0;
  let choice: CaptionsChoice = {};
  let chosen: CaptionsChoice | null = null;
  let last: TextTrack | null = null;
  let settles = 0;
  let state = initial;
  /** The tracks that have been on. Off again, that is somebody's will. */
  const known = new WeakSet<TextTrack>();

  const listTracks = () =>
    Array.from(element?.textTracks ?? []).filter(
      ({ kind }) => kind === "captions" || kind === "subtitles",
    );

  /** A hidden track counts as on only while the page draws it: else it is off, or a script reads it. */
  function findOn(tracks: readonly TextTrack[]): TextTrack | null {
    const showing = tracks.find(({ mode }) => mode === "showing");
    if (showing || looks.length === 0) return showing ?? null;
    const hidden = tracks.filter(({ mode }) => mode === "hidden");
    return hidden.find((track) => track === state.current) ?? hidden[0] ?? null;
  }

  /** The track that was chosen, `null` for none, `undefined` when the choice says nothing here. */
  function findChosen(tracks: readonly TextTrack[]): TextTrack | null | undefined {
    const { language, label } = choice;
    if (language === undefined || language === null) return language;
    return (
      tracks.find((track) => track.language === language && track.label === label) ??
      (language ? tracks.find((track) => track.language === language) : undefined)
    );
  }

  /** Puts one track on in the way that is right now, and the others off. */
  function apply(tracks: readonly TextTrack[], current: TextTrack | null): void {
    const drawn = looks.length > 0 && element !== null && !inOwnWindow(element);
    const on = drawn ? "hidden" : "showing";
    for (const track of tracks) {
      // The one before goes off too: hidden, it would count as on again. Another hidden one is a script's.
      const off = track.mode === "showing" || track === state.current;
      const mode = track === current ? on : off ? "disabled" : track.mode;
      if (track.mode !== mode) track.mode = mode;
    }
    if (current) {
      last = current;
      known.add(current);
    }
    const given = looks[looks.length - 1];
    const look = given
      ? { size: choice.size ?? given.size, backdrop: choice.backdrop ?? given.backdrop }
      : null;
    const before = state;
    const sameTracks =
      before.tracks.length === tracks.length && before.tracks.every((t, i) => t === tracks[i]);
    const sameLook = before.look?.size === look?.size && before.look?.backdrop === look?.backdrop;
    if (
      sameTracks &&
      sameLook &&
      before.current === current &&
      before.drawn === drawn &&
      before.chosen === chosen
    )
      return;
    state = {
      tracks: sameTracks ? before.tracks : tracks,
      current,
      drawn,
      look: sameLook ? before.look : look,
      chosen,
    };
    for (const listener of [...listeners]) listener();
  }

  function refresh(): void {
    const tracks = listTracks();
    const wanted = Date.now() < settles ? findChosen(tracks) : undefined;
    if (wanted !== undefined) {
      if (wanted === null) turnOff(tracks);
      apply(tracks, wanted);
      return;
    }
    const current = findOn(tracks);
    // Somebody else's choice counts from here on, but it isn't kept for the next visit.
    if (choice.language !== undefined && tracks.length > 0 && Date.now() >= settles)
      choice = { ...choice, ...describe(current) };
    apply(tracks, current);
  }

  function turnOff(tracks: readonly TextTrack[]): void {
    for (const track of tracks) if (track.mode !== "disabled") track.mode = "disabled";
  }

  /** WebKit reads the mark `default` and leaves the track off: whoever made the page wants it seen. */
  function onLoaded(): void {
    onNews();
    if (state.current || choice.language !== undefined) return;
    const marked = Array.from(element?.querySelectorAll("track") ?? []).find((t) => t.default);
    const track = state.tracks.find((t) => t === marked?.track);
    if (track && !known.has(track)) apply(state.tracks, track);
  }

  function onNews(): void {
    settles = Date.now() + SETTLES;
    refresh();
  }

  function listen(media: HTMLMediaElement, how: "addEventListener" | "removeEventListener"): void {
    // An old web view may have no list, and jsdom's hears of nothing.
    const list = media.textTracks as Partial<TextTrackList> | undefined;
    list?.[how]?.("change", refresh);
    list?.[how]?.("addtrack", onNews);
    list?.[how]?.("removetrack", refresh);
    media[how]("loadstart", onNews);
    media[how]("loadedmetadata", onLoaded);
    for (const type of windowEvents) media[how](type, refresh);
  }

  function bind(next: HTMLMediaElement | null): void {
    if (next === element) return;
    if (element) listen(element, "removeEventListener");
    element = next;
    if (next) {
      listen(next, "addEventListener");
      onNews();
    } else refresh();
  }

  function choose(track: TextTrack | null): void {
    choice = { size: choice.size, backdrop: choice.backdrop, ...describe(track) };
    chosen = choice;
    const tracks = listTracks();
    for (const other of tracks)
      if (other !== track && other.mode !== "disabled") other.mode = "disabled";
    apply(tracks, track);
  }

  return {
    getState: () => state,
    subscribe(listener) {
      const call = () => listener();
      listeners.add(call);
      return () => {
        listeners.delete(call);
      };
    },
    watch(next) {
      if (!next) return () => {};
      watchers = next === element ? watchers + 1 : 1;
      bind(next);
      return () => {
        if (next !== element) return;
        watchers--;
        if (watchers === 0) bind(null);
      };
    },
    draw(look) {
      const tracks = listTracks();
      const before = findOn(tracks);
      looks.push(look);
      apply(tracks, before);
      return () => {
        const now = listTracks();
        const on = findOn(now);
        looks.splice(looks.indexOf(look), 1);
        apply(now, on);
      };
    },
    choose,
    toggle() {
      const { current, tracks } = state;
      if (current) return choose(null);
      const own = typeof navigator === "undefined" ? "" : (navigator.language ?? "");
      choose(
        findChosen(tracks) ??
          tracks.find((track) => track === last) ??
          tracks.find(({ language }) => language && own.startsWith(language)) ??
          tracks[0] ??
          null,
      );
    },
    setLook(look) {
      choice = { ...choice, ...look };
      chosen = choice;
      apply(listTracks(), state.current);
    },
    restore(stored) {
      choice = stored;
      onNews();
    },
  };
}

const stores = new WeakMap<MediaStore, CaptionsStore>();

/**
 * The captions of a player, for each part that shows or changes them. The element's own tracks are the
 * truth: whoever turns one on, the state says so.
 */
export function captionsOf(player: MediaStore): CaptionsStore {
  let store = stores.get(player);
  if (!store) {
    store = createCaptions();
    stores.set(player, store);
  }
  return store;
}
