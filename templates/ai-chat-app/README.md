# Tabbershaw, an app to talk with an assistant

A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key or an account: a stand-in answers, with texts that were written beforehand, and says so below the box to ask in.

Every question is a coloured card, and its tab stays in sight at the edge. The question whose answer you read stays on top as one line. `Ctrl .` closes all answers into a register, with the first sentence of each and a search, and opens the conversation again at the place that you choose. The other keys stand in the settings.

## Your assistant goes into one function

`assistant` in `lib/assistant.ts`. It gets the question with the conversation before it, and gives the answer piece by piece, as it comes. It runs on your server alone, so a key that you read from `process.env` there never reaches a browser. A sketch for a provider that streams stands above the function, and all pieces that there are in `lib/types.ts`: words, thoughts, steps, sources, a question for leave, the end, and what went wrong.

Three things are yours to do there:

- Hand `signal` on. It says that somebody has pressed Stop or closed the page, and without it your provider writes on at your cost.
- Say which passages an answer stands on, with a `source` each and `[^1]` in the text. The papers stand in `content/papers.ts`, and the stand-in looks through them in `lib/pretend/search.ts`. That is a search for words and no more.
- For an answer that broke off, `soFar` has what is there already. Give only what comes after it.

Then set `isPretend` in `content/site.ts` to `false`. The line below the box changes, and the list of things that can go wrong leaves the settings. To take the stand-in out altogether, delete `lib/pretend/` and what TypeScript then points to: `troubles` in `components/settings-view.tsx`, the part for `NEXT_PUBLIC_WITHOUT_SERVER` in `lib/ask.ts`, and `content/samples.ts`, which takes its answers from there.

## Make it yours

Tabbershaw is an invented orchard, and all its papers and conversations are invented.

1. **Name and address:** `content/site.ts` has the name, the web address, the mail address and every page. Menus, links, titles, the sitemap and the pictures beside shared links follow it. Choose `keptAs` there before anybody uses the app: browsers keep conversations under that name.
2. **Logo:** `components/brand.tsx`, and `app/icon.svg` for the sign in the browser's tab.
3. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. The five colours of the cards and that of the desk stand in `app/globals.css`, for day and for night. `colour` in `content/site.ts` and `app/icon.svg` are changed by hand.
4. **What the assistant reads:** `content/papers.ts`, in passages with a heading each. A source leads to one of them.
5. **Questions to begin with:** `content/starters.ts`.
6. **Ways to answer:** `content/ways.ts` names Quick and Thorough. Your function gets the chosen one as `asked.way`, for another model or for more time to think.
7. **Conversations at the start:** `content/samples.ts`. If `sampleChats` gives an empty list, a new browser has none.
8. **Keys:** `content/keys.ts`.
9. **A wrong address:** `components/not-found-page/not-found-page-data.tsx`.

## Where things are kept

Conversations and files are in the browser of whoever asks, and nowhere else. `lib/database.ts` has the five functions that read and write them. Put your server in their place if people should find their conversations on every device.

A question that is asked without a connection stays in view, is kept, and goes out by itself once there is one, also when the page was closed meanwhile. That is why the first page opens a conversation in its place and doesn't fetch another page for it. Pages that weren't open yet need a connection.

A question goes to your server with the last 41 messages and the files of that conversation, and `lib/limits.ts` says how much that may be. The server keeps none of it.

Text from the assistant is never trusted. `lib/markdown.ts` reads it into paragraphs, lists, tables and code, and has no way for HTML. A link that isn't a whole address for the web or for mail stays plain words, and a picture is a link and isn't loaded: its address could carry what was said to somebody else.

## Before it goes live

- [ ] `lib/assistant.ts` asks your provider, and `isPretend` is `false`.
- [ ] Somebody looks who asks, and how often. As it comes, anybody who reaches `app/api/chat/route.ts` can ask at your cost. A sign-in and a limit for each person belong there. Answer with the status 429 and `retry-after`, and the page counts the seconds down.
- [ ] Your host lets an answer take its time. `maxDuration` in the same file asks for five minutes.
- [ ] `url` and `email` in `content/site.ts` are yours. Until then every page tells search engines that it belongs to `tabbershaw.example`.
- [ ] The papers, the questions and the conversations of the orchard are gone. Search for `orchard` in the project.
- [ ] The privacy page is your own. `content/privacy.tsx` is a sample for an orchard that doesn't exist, says so above, and is no legal advice. Yours has to name your provider, since all questions and files go there. Have a lawyer read it, and then empty `notices`.
- [ ] The logo and `app/icon.svg` are yours.

`npm run build` writes an app that any host for Next.js can serve. It needs a server, for the answers. If it stands below a path, such as `/ask`, set `NEXT_PUBLIC_BASE_PATH=/ask` both when you build it and when you start it with `npm start`.
