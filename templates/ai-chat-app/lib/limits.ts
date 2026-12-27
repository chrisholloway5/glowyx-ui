/** What a question may weigh on its way to the server, in letters. The page keeps to it, and the server looks after. */
export const limits = {
  question: 20_000,
  manner: 2_000,
  /** Messages that go along: the last ones. More cost more, and few answers get better by it. */
  messages: 41,
  allMessages: 300_000,
  files: 10,
  /** One file, in bytes. */
  file: 400_000,
  allFiles: 1_500_000,
  /** All of it, written as JSON. */
  body: 4_000_000,
};
