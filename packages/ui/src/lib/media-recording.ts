/** What a recorder of a microphone, a camera or a screen does now. */
export type RecordingState = "idle" | "asking" | "recording" | "paused" | "error";

/** One recording that has ended. */
export interface RecordingDetails {
  /** How long it is without its pauses, in milliseconds. */
  duration: number;
  /** What the browser made of it, such as `"audio/webm;codecs=opus"`. */
  type: string;
}

/** What the app sees. `Reason` is why it is in the state `"error"`. */
export interface RecordingAnswers<Reason extends string> {
  state: RecordingState;
  error: Reason | null;
  stream: MediaStream | null;
  startedAt: number | null;
  pausedAt: number | null;
}

export interface RecordingOptions {
  maxDuration: number;
  timeslice: number;
  /** Whether anybody wants the pieces. */
  live: boolean;
  /** What to record, when the browser can. */
  type?: string | undefined;
  videoBitsPerSecond?: number | undefined;
  audioBitsPerSecond?: number | undefined;
  onComplete: (recording: Blob, details: RecordingDetails) => void;
  onData: (chunk: Blob) => void;
}

export const idle: RecordingAnswers<never> = {
  state: "idle",
  error: null,
  stream: null,
  startedAt: null,
  pausedAt: null,
};

/** The first that the browser can record: Chrome and Firefox take WebM, Safari MP4. */
const audioTypes = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];
const videoTypes = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
  "video/mp4",
];

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

/** Ends every track, which turns the light of a camera or a microphone off. */
export function turnOff(stream: MediaStream | null) {
  for (const track of stream?.getTracks() ?? []) track.stop();
}

/** One recording, from the question for the stream to its end. */
interface Session {
  /** No longer wanted. */
  dropped?: boolean | undefined;
  /** Told to end: what is left of it is on its way. */
  ending?: boolean | undefined;
  recorder?: MediaRecorder | undefined;
  end?: (() => void) | undefined;
}

/**
 * Records one stream after the other and tells `publish` what it does. With `ask` it fetches the stream
 * itself and turns it off at the end; one that `start` gets is the app's, and stays as it is.
 */
export function createRecording<Reason extends string>(
  publish: (answers: RecordingAnswers<Reason | "failed">) => void,
) {
  type Answers = RecordingAnswers<Reason | "failed">;
  let options: RecordingOptions;
  let session: Session | null = null;
  let gone = false;
  let answers: Answers = idle;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** What was recorded up to the last pause, and since when it has gone on, by a clock nobody can set. */
  let recorded = 0;
  let since: number | null = null;

  const say = (change: Partial<Answers>) => {
    answers = { ...answers, ...change };
    publish(answers);
  };
  const fail = (error: Reason | "failed") => {
    session?.end?.();
    session = null;
    say({ ...idle, state: "error", error });
  };
  const soFar = () => recorded + (since === null ? 0 : performance.now() - since);

  const setTimer = () => {
    clearTimeout(timer);
    if (since === null || !(options.maxDuration < Number.POSITIVE_INFINITY)) return;
    const rest = Math.max(0, options.maxDuration - soFar());
    // Looks again after a wait that was cut short, and when a timer runs out a moment early.
    timer = setTimeout(
      () => {
        if (soFar() >= options.maxDuration) api.stop();
        else setTimer();
      },
      Math.min(LONGEST, Math.ceil(rest)),
    );
  };
  /** Stops the clock and returns the length. */
  const halt = () => {
    recorded = soFar();
    since = null;
    clearTimeout(timer);
    return recorded;
  };

  /** What is recorded now is no longer wanted. */
  const drop = () => {
    if (session) session.dropped = true;
    session?.end?.();
    session = null;
  };

  const record = (own: Session, stream: MediaStream, isOurs: boolean) => {
    const { live, timeslice, videoBitsPerSecond, audioBitsPerSecond } = options;
    const tracks = stream.getTracks();
    const has = (kind: string) =>
      tracks.some((track) => track.kind === kind && track.readyState !== "ended");
    // Firefox waits for ever for the sound that a type names and the stream hasn't.
    const isMute = !has("audio");
    const type = [options.type, ...(has("video") ? videoTypes : audioTypes)].find(
      (one) => one && !(isMute && one.includes(",")) && MediaRecorder.isTypeSupported?.(one),
    );
    const recorder = new MediaRecorder(stream, {
      ...(type && { mimeType: type }),
      ...(videoBitsPerSecond && { videoBitsPerSecond }),
      ...(audioBitsPerSecond && { audioBitsPerSecond }),
    });
    const chunks: Blob[] = [];
    let duration = 0;
    let error: "failed" | null = null;

    /** Ended from outside: the device was pulled out, or the sharing ended in the browser's own bar. */
    const onEnded = () => {
      if (stream.getTracks().every((track) => track.readyState === "ended")) own.end?.();
    };
    own.recorder = recorder;
    own.end = () => {
      if (own.ending) return;
      own.ending = true;
      duration = halt();
      if (recorder.state !== "inactive") recorder.stop();
      // Or a stream that goes on would keep every recording ever made of it.
      for (const track of tracks) track.removeEventListener("ended", onEnded);
      if (isOurs) turnOff(stream);
    };
    recorder.onstart = () => {
      if (own.dropped || own.ending) return;
      since = performance.now();
      setTimer();
      say({ state: "recording", stream, startedAt: Date.now() });
    };
    recorder.ondataavailable = ({ data }) => {
      if (own.dropped || data.size === 0) return;
      chunks.push(data);
      if (options.live) options.onData(data);
    };
    recorder.onerror = () => {
      error = "failed";
      own.end?.();
    };
    recorder.onstop = () => {
      // Without a word from us when the stream ended by itself.
      own.end?.();
      if (own.dropped) return;
      // Somebody may have begun anew while the last piece was on its way.
      if (session === own) {
        if (error) fail(error);
        else {
          session = null;
          say(idle);
        }
      }
      if (chunks.length === 0) return;
      const made = recorder.mimeType || type || chunks[0]?.type || "";
      options.onComplete(new Blob(chunks, { type: made }), { duration, type: made });
    };
    for (const track of tracks) track.addEventListener("ended", onEnded);
    recorder.start(live ? timeslice : undefined);
  };

  /** Whether a new one can begin: not while one goes on, and not in a component that has gone. */
  const isBusy = () => gone || (session !== null && !session.ending);

  const api = {
    set(next: RecordingOptions) {
      options = next;
      setTimer();
    },
    fail,
    isBusy,
    /** Records a stream of the app's. Returns whether it does. */
    start(stream: MediaStream) {
      if (isBusy()) return false;
      session = {};
      recorded = 0;
      if (answers !== idle) say(idle);
      try {
        record(session, stream, false);
        return true;
      } catch {
        fail("failed");
        return false;
      }
    },
    /** Asks for a stream and records it. `reasonOf` turns the refusal into a word. */
    async ask(
      getStream: () => Promise<MediaStream>,
      reasonOf: (error: unknown) => Reason | "failed",
    ) {
      if (isBusy()) return;
      const own: Session = {};
      session = own;
      recorded = 0;
      say({ ...idle, state: "asking" });
      let stream: MediaStream | null = null;
      try {
        stream = await getStream();
        // Nobody else would turn it off when the answer comes too late.
        if (own.dropped) turnOff(stream);
        else record(own, stream, true);
      } catch (error) {
        turnOff(stream);
        if (!own.dropped) fail(reasonOf(error));
      }
    },
    pause() {
      if (answers.state !== "recording" || session?.recorder?.state !== "recording") return;
      session.recorder.pause();
      halt();
      say({ state: "paused", pausedAt: Date.now() });
    },
    resume() {
      if (answers.state !== "paused" || session?.recorder?.state !== "paused") return;
      session.recorder.resume();
      since = performance.now();
      setTimer();
      const { startedAt, pausedAt } = answers;
      say({
        state: "recording",
        startedAt: (startedAt ?? 0) + Date.now() - (pausedAt ?? 0),
        pausedAt: null,
      });
    },
    stop() {
      // While it still asks there is nothing to hand over.
      if (answers.state === "asking") api.cancel();
      else session?.end?.();
    },
    cancel() {
      drop();
      if (answers !== idle) say(idle);
    },
    /** The component is there. Returns what ends everything without a word to anybody. */
    mount() {
      gone = false;
      // React keeps the state of what it only hides (Activity), and of a file that is saved while one works
      // on it. The recording is gone by then.
      publish(answers);
      return () => {
        gone = true;
        // stop() and closing the panel in one press: that recording is still wanted.
        if (!session?.ending) drop();
        // StrictMode takes the component away and brings it back with its state.
        answers = idle;
      };
    },
  };
  return api;
}
