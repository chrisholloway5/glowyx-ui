# Getting Glowyx UI seen

Where Glowyx UI can be published and listed, on GitHub and elsewhere, so React developers find it. Written on 2026-12-23, brought up to date on 2026-12-24: `0.1.0` is on npm, and `0.2.0`, with the effects and the complete docs, is being finished.

**The rule:** launch once, loudly. `0.1.0` was a quiet release. Launch when `0.2.0` is on npm and its docs are online: the effects are what a launch shows. A Show HN or a Reddit post about something unfinished uses up the one chance to be new. Until then, take the quiet steps below. Each one helps later.

## Already in place

- **npm:** [`glowyx-ui`](https://www.npmjs.com/package/glowyx-ui) 0.1.0, since 24 December 2026, with provenance, a description, keywords and the repository link. jsDelivr and unpkg mirror it by themselves.
- **GitHub Release** `v0.1.0`, with notes.
- **Docs site:** https://glowyx-ui.com/, its own address, deployed from `main` by GitHub Actions. GitHub Pages sends visitors of the old github.io address there.
- **Copy registry:** https://glowyx-ui.com/r/registry.json, for `npx shadcn add`.
- **GitHub Sponsors** button.
- **Repository:**
  - 20 topics, which is GitHub's maximum, matching how people search: react, react-components, shadcn-ui, tailwindcss, base-ui and so on
  - Discussions, a wiki and issue forms
  - a pinned roadmap issue (#1)
  - CodeQL, the OpenSSF Scorecard and Dependabot

## Where it stands on 26 December 2026

`0.2.2` is on npm and the docs are online. No search engine shows the site yet, and Context7 doesn't have it.

**Sent and waiting for review:**

- shadcn registry directory: [shadcn-ui/ui#13377](https://github.com/shadcn-ui/ui/pull/13377). shadcn merges these in batches.
- [registry.directory](https://registry.directory): sent through its submit API with six featured items. Add `"namespace": "@glowyx"` there once #13377 is merged.
- Curated lists:
  - [awesome-shadcn-ui#904](https://github.com/birobirobiro/awesome-shadcn-ui/pull/904)
  - [awesome-react-components#747](https://github.com/brillout/awesome-react-components/pull/747)
  - [bytefer/awesome-shadcn-ui#87](https://github.com/bytefer/awesome-shadcn-ui/pull/87)
  - [awesome-ui-component-library#108](https://github.com/anubhavsrivastava/awesome-ui-component-library/pull/108)
  - [awesome-accessibility#298](https://github.com/lukeslp/awesome-accessibility/pull/298)
- Merged: [awesome-uikit](https://github.com/jaywcjlove/awesome-uikit).

**Not yet, because of the lists' own rules:**

| List | What it needs | Earliest |
|---|---|---|
| Best of JS | 100 stars | at 100 stars |
| officialrajdeepsingh/awesome-nextjs | 100 stars | at 100 stars |
| sorrycc/awesome-javascript | 100 stars and 90 days of history | about 22 March 2027 |
| awesome-icons | a wait of a couple of weeks, and a statement about any use of AI | about 5 January 2027 |
| awesome-dataviz | 20 stars | at 20 stars |
| enaqx/awesome-react | asks not to be used for new projects | when it has real users |
| aniftyco/awesome-tailwindcss | entries written by the owner by hand, with no AI help | the owner's call |

**Open, for the owner:**

- **Bing Webmaster Tools:** import the site from Search Console, submit `sitemap.xml`, and put the code in `verification.bing` in `apps/docs/src/content/site.ts`. Bing hasn't indexed the site, and assistants that search the web through Bing can't find it.
- **Search Console:** submit `sitemap.xml` and ask for indexing of the front page, Getting started, All components, the Theme maker and the category pages. The domain is verified already.
- **Context7:** add the repository at <https://context7.com/add-library>. `context7.json` in the root says which folders to read and gives coding agents the rules for using the library.
- **Social preview image:** still to upload.

**Ideas for later in the repository:**

- Pages that compare Glowyx with shadcn/ui, MUI, Mantine and Recharts, with honest trade-offs. Searches like "shadcn alternative" and "accessible react chart library" are where a new library can rank.
- An IndexNow key and a step after each deploy that tells Bing which pages changed.
- `/llms-full.txt`.
- `/favicon.ico`.
- An "Open in v0" link on component pages.

## On GitHub

| What | Why it helps | When | Who |
|---|---|---|---|
| A short screen recording of the effects at the top of the README. The badges are there already | The README is the landing page for everyone who arrives from a link or a search | With `0.2.0` | repository |
| A **GitHub Release** for each version, with notes from the changelog | Watchers get notified. Releases show in the repo's sidebar and in feeds and newsletters that track releases | Done for `0.1.0`; each version from now | owner publishes it |
| An **Announcements** post in Discussions for each release, with a GIF | Notifies everyone watching the repo. None posted yet | From `0.2.0` | repository drafts, owner posts |
| A **starter app** in the repo (`examples/vite`), with an "Open in StackBlitz" link. StackBlitz opens a GitHub folder directly | "Try it in ten seconds, no install" turns a visitor into a user | Open | repository |
| `good first issue` and `help wanted` labels on small, real tasks. The labels exist; no issue has one yet | GitHub lists them on the repo's `/contribute` page, and goodfirstissue.dev and up-for-grabs.net list projects that add themselves. Contributors bring their own networks | When there are small tasks to hand out | repository |
| A **social preview image** (Settings → General → Social preview), such as `.github/assets/social-preview.png` | It's the picture shown when the repo link is shared on X, LinkedIn, Slack or Discord | Open. GitHub has no API for it, so it's an upload | **owner** |
| GitHub Trending | It comes from a burst of stars in a short time, which only launch day produces (below) | Launch | — |

**Not worth doing:**
- **GitHub Packages:** it needs a scoped name such as `@chrisholloway5/glowyx-ui`, and nobody installs React libraries from it.
- **GitHub Marketplace:** it only lists Actions and Apps.
- **Copies of the docs on Vercel, Netlify or Cloudflare:** two copies of the same pages split their search ranking.

## The docs site as the search engine magnet

Built, and online once `0.2.0` is merged: `sitemap.xml` and `robots.txt`, a title, description and canonical address on every page, and an image for shared links.

**Open, for the owner:** submit the sitemap to [Google Search Console](https://search.google.com/search-console) and Bing Webmaster Tools. They need your account. Each gives a verification code, which goes into `apps/docs/src/content/site.ts`.

## Package registries

- **shadcn registry directory:** a pull request to `shadcn-ui/ui` that adds `@glowyx` to `apps/v4/registry/directory.json`. After that, `npx shadcn add @glowyx/aurora` works without a URL, and the registry appears in the directory at ui.shadcn.com. The directory needs a public registry index at `/r/registry.json`, and Glowyx's is live. Open, best once `0.2.0` is online. ([how to submit](https://ui.shadcn.com/docs/registry/registry-index))
- **21st.dev:** a large community catalog of React and Tailwind components that design engineers browse. Publish the effects there with its CLI (`21st publish`), then submit each one for featuring. Every listing links back. It needs your 21st.dev account. ([publishing guide](https://help.21st.dev/publishing/quick-start))

## Curated lists

Each is a pull request or a short form. None is sent yet. Read each list's contributing rules first; some want a minimum of stars or age.

- [awesome-shadcn-ui](https://github.com/birobirobiro/awesome-shadcn-ui): pull request
- [shadcn.io's Awesome shadcn/ui](https://www.shadcn.io/awesome/submit): form, reviewed by a person
- [awesome-react-components](https://github.com/brillout/awesome-react-components): pull request
- [Best of JS](https://bestofjs.org): suggest it with a GitHub issue on their repo
- [best-of-react](https://github.com/LukasMasuch/best-of-react): pull request to its project list

## Launch week, after `0.2.0`

Spread the posts over a week, each linking the docs. Every post needs your accounts.

1. **Day 1, Show HN** on Hacker News, a Tuesday to Thursday morning US time. Lead with what's different: accessible Base UI components plus animated effects that honour reduced motion, installed as a package or copied with the shadcn CLI. Answer every comment that day.
2. **Day 1, X, Bluesky and LinkedIn:** a 20-second screen recording of the effects, then the same page with reduced motion on.
3. **Day 2, Reddit:**
   - r/reactjs, r/nextjs, r/tailwindcss and r/webdev
   - each has its own self-promotion rules, and some only allow it in a weekly thread
4. **Day 3, Product Hunt** (developer tools).
5. **Days 3–5, newsletters:**
   - This Week in React: reply to one of its emails with a title and the link ([curation format](https://thisweekinreact.com/curator))
   - React Status and JavaScript Weekly
   - Bytes
6. **The same week, a technical article** on dev.to or Hashnode. Technical stories travel further than announcements. For example: "Shipping one React library as an npm package and a shadcn registry from the same source".
7. **Reactiflux Discord:** its showcase channel.

## After launch: keep it growing

- For every release, post on Discussions and social media with a GIF. The charts and the dashboard make the strongest pictures.
- Answer issues within a day or two, and keep a few `good first issue`s open.
- Write one technical post for each release. Candidates: reduced-motion effects, accessible menus, the toast queue, the dashboard's charts.
- Once people build with it, add a "Made with Glowyx UI" page.

## Still open, by who does it

| Owner (their accounts) | In the repository |
|---|---|
| Upload the social preview image | README recording |
| Approve `0.2.0` on npm with the second factor ([how](releasing.md)) | The changelog and the notes of its GitHub Release |
| OpenSSF Best Practices badge | Drafts of the announcements and posts |
| Search Console and Bing verification | The shadcn directory and curated-list pull requests |
| 21st.dev account; launch-week posts (HN, X, Reddit, Product Hunt, newsletters) | A StackBlitz starter |
