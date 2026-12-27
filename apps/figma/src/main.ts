/** The plugin's main code: opens the window, and draws what it is asked for. */
import type { Figma, Ui } from "./api.ts";
import { makeKit } from "./make.ts";
import { Asking, type FromWindow, type ToWindow } from "./talk.ts";

declare const figma: Figma & {
  readonly ui: Ui;
  showUI(html: string, options: { width: number; height: number; themeColors: boolean }): void;
  /** Ends a step that Undo takes back. */
  commitUndo(): void;
};
/** What stands in ui.html. */
declare const __html__: string;
declare function setTimeout(run: () => void, delay: number): number;

figma.showUI(__html__, { width: 360, height: 560, themeColors: true });

const send = (message: ToWindow) => figma.ui.postMessage(message);
const asking = new Asking(send);
let busy = false;
let goes = true;

figma.ui.onmessage = async (message: FromWindow) => {
  asking.hear(message);
  if (message.is === "stop") goes = false;
  if (message.is !== "make" || busy) return;
  busy = true;
  goes = true;
  try {
    const report = await makeKit(
      figma,
      await asking.source(),
      message.wish,
      async (what, share) => {
        send({ is: "step", what, share });
        // Lets Figma draw the window and hear its Stop button.
        await new Promise<void>((on) => {
          setTimeout(on, 0);
        });
        return goes;
      },
    );
    figma.commitUndo();
    send({ is: "done", report });
  } catch (error) {
    send({ is: "failed", why: error instanceof Error ? error.message : String(error) });
  } finally {
    busy = false;
  }
};
