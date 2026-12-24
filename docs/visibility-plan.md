# Getting Glowyx UI seen

Where Glowyx UI can be published and listed, on GitHub and elsewhere, so React developers find it. Written on 2026-12-23. The order has changed since: `0.1.0` now comes first, with the components, the charts and two effects. The other effects (`0.2.0`, milestone 6) and the complete docs (milestone 7) follow.

**The rule:** launch once, loudly, when people can install it. Make `0.1.0` a quiet release, and launch when milestones 6 and 7 are done too: the effects are what a launch shows. A Show HN or a Reddit post about something unfinished uses up the one chance to be new. Until then, do the quiet steps below. Each one helps later.

## Already in place

- **Docs site:** https://chrisholloway5.github.io/glowyx-ui/, deployed from `main` by GitHub Actions.
- **Copy registry:** https://chrisholloway5.github.io/glowyx-ui/r/registry.json, for `npx shadcn add`.
- **Repository:**
  - 20 topics, which is GitHub's maximum, matching how people search: react, react-components, shadcn-ui, tailwindcss, base-ui and so on
  - Discussions, a wiki and issue forms
  - a pinned roadmap issue (#1) and one milestone per roadmap step
  - CodeQL, the OpenSSF Scorecard and Dependabot
- **npm package metadata:** a description, keywords, the docs as its homepage, and the repository link.

## On GitHub

| What | Why it helps | When | Who |
|---|---|---|---|
| A short screen recording of the effects at the top of the README. The badges are there already | The README is the landing page for everyone who arrives from a link or a search | With `0.2.0` | me |
| A **GitHub Release** for each version, with notes from the changelog | Watchers get notified. Releases show in the repo's sidebar and in feeds and newsletters that track releases | From `0.1.0` | me |
| An **Announcements** post in Discussions for each milestone, with a GIF | Notifies everyone watching the repo. Issue #1's comment reaches only that issue's subscribers | From milestone 3 | me |
| A **starter app** in the repo (`examples/vite`), with an "Open in StackBlitz" link. StackBlitz opens a GitHub folder directly | "Try it in ten seconds, no install" turns a visitor into a user | Milestone 7 (docs complete) | me |
| `good first issue` and `help wanted` labels on small, real tasks | GitHub lists them on the repo's `/contribute` page, and goodfirstissue.dev and up-for-grabs.net list projects that add themselves. Contributors bring their own networks | After `0.1.0`, when there are small tasks to hand out | me |
| A **social preview image** (Settings → General → Social preview) | It's the picture shown when the repo link is shared on X, LinkedIn, Slack or Discord | Now. GitHub has no API for it, so it's an upload | **you** |
| **GitHub Sponsors** button | Lets people support it. A visible Sponsors button also reads as "maintained" | Whenever you like | **you** |
| GitHub Trending | It comes from a burst of stars in a short time, which only launch day produces (below) | Launch | — |

**Not worth doing:**
- **GitHub Packages:** it needs a scoped name such as `@chrisholloway5/glowyx-ui`, and nobody installs React libraries from it.
- **GitHub Marketplace:** it only lists Actions and Apps.
- **Copies of the docs on Vercel, Netlify or Cloudflare:** two copies of the same pages split their search ranking. A custom domain on GitHub Pages is the better upgrade (below).

## The docs site as the search engine magnet

Milestone 7 (docs completeness) should include:

- **For me to add:**
  - a `sitemap.xml`. No `robots.txt` while the site is under a path: search engines read it at the top of a domain only
  - a title and description on every page
  - one OpenGraph image per component page, rendered at build time, so every shared link shows that component
  - canonical URLs
- **For you to do:**
  - Submit the sitemap to [Google Search Console](https://search.google.com/search-console) and Bing Webmaster Tools. They need your account, and you give me the verification tag to add.
  - Optionally, buy a short domain. GitHub Pages serves a custom domain free, and I can wire it up. GitHub Pages then redirects the github.io address to it.

## Package registries, after `0.1.0` is on npm

- **npm:**
  - **For you:** set up the trusted publisher, publish the GitHub Release and approve the staged version on npmjs.com. [Releasing](releasing.md) has the steps.
  - **No sign-up needed:** jsDelivr and unpkg mirror the package automatically. Socket, libraries.io and npm trends list it by themselves.
- **shadcn registry directory:** a pull request to `shadcn-ui/ui` that adds `@glowyx` to `apps/v4/registry/directory.json`. After that, `npx shadcn add @glowyx/aurora` works without a URL, and the registry appears in the directory at ui.shadcn.com. The directory needs a public registry index at `/r/registry.json`, and Glowyx's is already live. The design doc lists this as a post-launch step. I can open the PR. ([how to submit](https://ui.shadcn.com/docs/registry/registry-index))
- **21st.dev:** a large community catalog of React and Tailwind components that design engineers browse. Publish the effects there with its CLI (`21st publish`), then submit each one for featuring. Every listing links back. It needs your 21st.dev account. ([publishing guide](https://help.21st.dev/publishing/quick-start))

## Curated lists, after `0.1.0`

Each is a pull request or a short form. Read each list's contributing rules first; some want a minimum of stars or age.

- [awesome-shadcn-ui](https://github.com/birobirobiro/awesome-shadcn-ui): pull request
- [shadcn.io's Awesome shadcn/ui](https://www.shadcn.io/awesome/submit): form, reviewed by a person
- [awesome-react-components](https://github.com/brillout/awesome-react-components): pull request
- [Best of JS](https://bestofjs.org): suggest it with a GitHub issue on their repo
- [best-of-react](https://github.com/LukasMasuch/best-of-react): pull request to its project list

## Launch week, after `0.2.0` and milestone 7

Spread the posts over a week, each linking the docs. Every post needs your accounts. I can draft each one.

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

- For every release, post on Discussions and social media with a GIF. The charts and dashboard milestone makes the strongest pictures.
- Answer issues within a day or two, and keep a few `good first issue`s open.
- Write one technical post per milestone. Candidates: reduced-motion effects, accessible menus, the toast queue, the dashboard's charts.
- Once people build with it, add a "Made with Glowyx UI" page.

## Who does what

| You (your accounts) | Me (in this repo) |
|---|---|
| Upload the social preview image | README recording (with `0.2.0`) |
| Approve `0.1.0` on npm with your second factor ([how](releasing.md)) | The changelog, and the notes of each GitHub Release |
| GitHub Sponsors; OpenSSF Best Practices badge | Discussions announcements per milestone |
| Search Console and Bing verification; optional custom domain | Sitemap, page descriptions, OpenGraph images, a StackBlitz starter (milestone 7) |
| 21st.dev account; launch-week posts (HN, X, Reddit, Product Hunt, newsletters) | Drafts of every post; the shadcn directory and curated-list pull requests |
