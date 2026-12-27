type Post = (request: Request) => Promise<Response>;

/** A file of the template. Its imports begin with "@/", which the types of these tests know nothing of. */
export const fileOf = (path: string): Promise<Record<string, unknown>> =>
  import(`../../../../templates/account-area/${path}`);

const origin = "https://account.example";

export interface Answer {
  ok: boolean;
  data?: unknown;
  message?: string;
  errors?: Record<string, string>;
  retryAfter?: number;
  triesLeft?: number;
}

export interface Mail {
  id: string;
  kind: string;
  to: string;
  facts?: Record<string, string>;
  secret: string;
}

interface Sent {
  headers?: Record<string, string> | undefined;
  body?: string;
  /** Asks the sample about itself, and not the product. */
  isDesk?: boolean;
}

/** Somebody with a browser, who sends what they like to the server of the template. */
export class Visitor {
  readonly cookies = new Map<string, string>();
  /** The `set-cookie` lines of the last answer, as they came. */
  set: string[] = [];
  readonly address: string;

  constructor(address = "203.0.113.7") {
    this.address = address;
  }

  async request(act: string, input: unknown, { headers, body, isDesk }: Sent = {}) {
    const file = await fileOf(isDesk ? "app/api/sample/route.ts" : "app/api/route.ts");
    const response = await (file.POST as Post)(
      new Request(`${origin}/api?act=${act}`, {
        method: "POST",
        headers: {
          origin,
          host: "account.example",
          "content-type": "application/json",
          "x-forwarded-for": this.address,
          "user-agent": "Mozilla/5.0 (Windows NT 10.0) Firefox/150.0",
          cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; "),
          ...headers,
        },
        body: body ?? JSON.stringify(input),
      }),
    );
    this.set = response.headers.getSetCookie();
    for (const line of this.set) {
      const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(line) ?? [];
      if (/Max-Age=0/.test(line)) this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    return response;
  }

  async ask(act: string, input: unknown = null, headers?: Record<string, string>): Promise<Answer> {
    const response = await this.request(act, input, { headers });
    if (!response.ok) throw new Error(`${act}: ${response.status}`);
    return response.json();
  }

  /** The same, for what has to work. */
  async get<Data = unknown>(act: string, input: unknown = null): Promise<Data> {
    const { ok, data, ...why } = await this.ask(act, input);
    if (!ok) throw new Error(`${act} was refused: ${JSON.stringify(why)}`);
    return data as Data;
  }

  /** The same, for what must not. */
  async refused(act: string, input: unknown = null): Promise<Answer> {
    const answer = await this.ask(act, input);
    if (answer.ok) throw new Error(`${act} was done: ${JSON.stringify(answer)}`);
    return answer;
  }

  private async desk<Data>(act: string, input: unknown = null): Promise<Data> {
    return (await (await this.request(act, input, { isDesk: true })).json()).data;
  }

  /** Puts the sample into a state, by the words of stand-in/pretend.ts. Nothing takes time any more. */
  async pretend(words: string): Promise<this> {
    await this.desk("pretend", { words: `slow:1+${words}` });
    return this;
  }

  /** Gives the page of the payment service a card with these last digits. */
  async giveCard(last4: string): Promise<void> {
    await this.desk("card", { last4 });
  }

  /** The code that somebody's app shows now. */
  async code(): Promise<string> {
    const { app } = await this.desk<{ app: { code: string } | null }>("look");
    if (!app) throw new Error("they have no app");
    return app.code;
  }

  /** What the app shows for the key that they are just setting up. */
  async nextCode(): Promise<string> {
    const { nextApp } = await this.desk<{ nextApp: { code: string } | null }>("look");
    return nextApp?.code ?? "";
  }

  /** The newest mail to somebody, with the secret in it. */
  async mailTo(to: string, kind?: string): Promise<Mail> {
    const { mails } = await this.desk<{ mails: Mail[] }>("look");
    const mail = mails.find((each) => each.to === to && (kind ?? each.kind) === each.kind);
    if (!mail) throw new Error(`no mail ${kind ?? ""} to ${to}`);
    return this.desk("mail", { id: mail.id });
  }
}
