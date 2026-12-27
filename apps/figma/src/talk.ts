/**
 * What the plugin's two halves say to each other. The window (ui/window.ts) holds the kit's data, packed,
 * for only a page can unpack it; the main code draws, and asks for one part after another.
 */
import type { KitHead, KitIcon, KitPart } from "./kit.ts";
import type { Report, Source, Wish } from "./make.ts";

/** The names of the parts: "head", "icons/arrows" and "component/button". */
export type PartName = "head" | `icons/${string}` | `component/${string}`;

export type FromWindow =
  | { is: "make"; wish: Wish }
  | { is: "stop" }
  | { is: "part"; name: PartName; data: unknown }
  | { is: "missing"; name: PartName; why: string };

export type ToWindow =
  | { is: "need"; name: PartName }
  | { is: "step"; what: string; share: number }
  | { is: "done"; report: Report }
  | { is: "failed"; why: string };

/** The kit as the main code sees it: it asks the window and waits for the answer. */
export class Asking {
  readonly #send: (message: ToWindow) => void;
  readonly #waiting = new Map<PartName, { take(data: unknown): void; fail(error: Error): void }>();

  constructor(send: (message: ToWindow) => void) {
    this.#send = send;
  }

  hear(message: FromWindow): void {
    if (message.is !== "part" && message.is !== "missing") return;
    const waiting = this.#waiting.get(message.name);
    this.#waiting.delete(message.name);
    if (message.is === "part") waiting?.take(message.data);
    else waiting?.fail(new Error(message.why));
  }

  #ask(name: PartName): Promise<unknown> {
    return new Promise((take, fail) => {
      this.#waiting.set(name, { take, fail });
      this.#send({ is: "need", name });
    });
  }

  async source(): Promise<Source> {
    return {
      head: (await this.#ask("head")) as KitHead,
      component: async (id) => (await this.#ask(`component/${id}`)) as KitPart,
      icons: async (category) => (await this.#ask(`icons/${category}`)) as readonly KitIcon[],
    };
  }
}
