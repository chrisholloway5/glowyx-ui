/**
 * jsdom asks the global `setTimeout` for its next frame, and asks for no other until that one has come.
 * One that it asked for under fake timers never comes once a test has put the real ones back: jsdom does
 * it by itself when what has the focus is removed or disabled. From then on no test in the file would get
 * a frame, and a dialog that closes would stay in the page for ever. So a lost frame is asked for again.
 */
type Ask = (...args: unknown[]) => void;
type Frames = { requestFrame: Ask; requestStyleUpdate: Ask };

const { setTimeout: realTimeout } = globalThis;
const page = globalThis.document?.defaultView as unknown as { _renderingScheduler?: Frames } | null;
const frames = page?._renderingScheduler;
let waiting: { update: () => void; clock: unknown } | undefined;

function repeatLost(ask: Ask): Ask {
  return (...args) => {
    const clock = globalThis.setTimeout;
    const request = (update: () => void, delay?: number) => {
      const own = { update, clock };
      waiting = own;
      return clock(() => {
        if (waiting === own) waiting = undefined;
        update();
      }, delay);
    };
    if (waiting && waiting.clock !== realTimeout && waiting.clock !== clock) {
      request(waiting.update);
    }
    globalThis.setTimeout = request as typeof setTimeout;
    try {
      ask(...args);
    } finally {
      globalThis.setTimeout = clock;
    }
  };
}

if (frames) {
  frames.requestFrame = repeatLost(frames.requestFrame.bind(frames));
  frames.requestStyleUpdate = repeatLost(frames.requestStyleUpdate.bind(frames));
}
