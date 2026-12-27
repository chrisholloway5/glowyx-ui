# Wenna Tarrock, a site for somebody who shows their work

A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server. Only its form needs one, and until then it sends nothing (below).

## Make it yours

Wenna Tarrock doesn't exist, and nor do the works, their customers and the places. Nearly all words stand in `content/`, and all pictures in `public/work/`, so you can make the site yours and open only the two files of components that points 9 and 10 name:

1. **Name and address:** `content/site.ts` has the name, the trade, the web address, the mail address, when you are free and how soon you answer. Menus, titles, the sitemap and the pictures beside shared links follow it.
2. **Works:** `content/projects.ts` is one list, the newest first. A new work in it gets its page, its place on the first page, in the filter and in the sitemap by itself. `kinds` at its top are the words of the filter: name them as you like, and TypeScript shows you every work that still has an old one. Each work has at least one row of pictures.
3. **First page:** `content/home.tsx` has the large sentence, whose words lead to the works of a kind, and how many works hang below it.
4. **About you:** `content/life.ts` has the sentence, the story, the years and how long things take. The button on that page prints the story, the years and the works on two sheets. The picture at its top is `desk`, at the foot of `content/projects.ts`: a photograph of you does as well.
5. **Notes:** `content/notes.tsx`. They stand by their dates, the newest first. If you don't write, leave the list empty: the menu, the first page and the sitemap then go without them.
6. **Letters:** `content/contact.ts` has what people can choose in the form, which files they can add, and what happens after they have written.
7. **Small words:** `content/words.ts` has what stands on buttons, above lists and in the margin. For a site in another language, change `language`, `locale` and `inText` at its top, then the words, and at last `labels` at its foot: there go the words that the form and the large pictures bring along, such as “optional” and “Enter your name.”, which are English until you write your own.
8. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. Other typefaces also go into `app/fonts.ts`, so that a browser asks for them early. A new colour goes into two more places by hand: `colour` in `content/site.ts`, for the pictures beside shared links and the bar on a phone, and `app/icon.svg`.
9. **Privacy:** `content/privacy.tsx` is a sample, and a notice above it says so. It shows how such a text can be built. It is no legal advice, and nobody has checked whether it is enough anywhere. Put your own in its place, have a lawyer read it, and then empty `notices`. The small words of that page, such as “Contents”, are in `components/legal-page/legal-page-data.tsx`.
10. **A wrong address:** `components/not-found-page/not-found-page-data.tsx` has the words of that page. If you take a work down, write it into `removed` there, and an old link still leads on.

## Your pictures

A picture is a file in `public/work/` and an entry in `content/projects.ts`:

```ts
{
  src: addressOf("/work/boat.jpg"),
  width: 2400,
  height: 1600,
  alt: "A red boat on dry sand, seen from the front.",
  caption: "The boat, before the paint was dry.",
}
```

- `width` and `height` are those of the file. The page keeps the place, so nothing jumps while the picture loads.
- `alt` says what it shows, for people who don't see it. `caption` is what you want to say about it, and can be left out.
- Any shape does. In a work, each row of `rows` holds one picture or two side by side.
- For phones, add smaller files in `srcSet`, as the pictures that come with the site do. A file of 1700 pixels in WebP or JPEG is enough for most screens. AVIF is lighter still, but Edge before version 121 shows nothing in its place.

## The form waits for your server

It works as it stands, sends nothing, and says so to whoever tries it. No letter is kept anywhere. `send` in `lib/send.ts` gets what people wrote and their files. Put your request there and delete `isPretend`: TypeScript then shows you the sentence in `components/letter-form.tsx` that goes with it. To see what happens when no server answers, write from `offline@example.com`: the form keeps the letter and offers to send it as a mail.

## Before it goes live

- [ ] `url` in `content/site.ts` is your address. Until then every page tells search engines that it belongs to `wennatarrock.example`, and a shared link has no picture.
- [ ] `email` there is yours, and `free` and `reply` are true.
- [ ] `isSample` in `content/site.ts` is `false`. Until then the foot of every page says that the person, the works and their customers are invented.
- [ ] The works, their customers and what came of them are yours, and those you name have agreed to it. Nothing is left in `public/work/` that you don't show.
- [ ] The years in `content/life.ts` and the notes are yours.
- [ ] The form reaches your server, and the server refuses files that are too large or of another kind: the form's own check is only a help to people.
- [ ] `app/icon.svg` is yours.
- [ ] Your own privacy notice is there, a lawyer has read it, and the notice above it is gone. The site as it comes sets no cookies and loads nothing from other servers. Statistics, a film from elsewhere or a form that reaches your server change that.

`npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/shop`, set `NEXT_PUBLIC_BASE_PATH=/shop` both when you build it and when you start it with `npm start`.
