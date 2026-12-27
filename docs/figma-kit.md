# The Figma kit

For the owner. The kit is made from the code by a Figma plugin of our own, in [`apps/figma`](../apps/figma). Making the plugin needs no Figma account. Drawing the file and publishing it needs yours, so nobody else can do steps 2 to 4. Designers have [a page of their own](https://glowyx-ui.com/docs/figma-kit/).

The examples use 0.3.0, the first version with a kit.

**The plugin hasn't run in Figma yet.** So far it has only drawn into a stand-in for Figma, a program of ours that refuses what Figma refuses, as far as Figma's documentation says it. Step 2 is its first real run. Something may still go wrong there, so it begins with one category.

## 1. Make the plugin

On the commit of the release, because the kit shows its version:

```bash
git fetch --tags && git switch --detach v0.3.0
npm ci
npx playwright install chromium
npm run build
npm run figma:kit
```

The last line opens every component in a browser. It takes an hour or two the first time, and only what has changed is read again after that. It ends with how many variables, icons, components and layers the kit has, and it names each component that is left out, with the reason. The plugin is then in `apps/figma/dist`.

## 2. Draw the file

1. Open Figma's desktop app. The one in the browser can't read a plugin from your disk.
2. Make a new design file in your drafts, and name it `Glowyx UI`.
3. In the Figma menu at the top left, choose **Plugins → Development → Import new plugin from manifest…** and take `apps/figma/dist/manifest.json`. You do this once. Figma opens the plugin from this folder each time, so a later version is found by itself.
4. Choose **Plugins → Development → Glowyx UI kit**.
5. Take away the tick at **Everything**, set the one at **Overlays**, and press **Make the kit**. Compare the page **Overlays**, or on the free plan the section, with [the components on the site](https://glowyx-ui.com/docs/components/): Dialog, Menu, Tooltip. If it looks right, go on. If it doesn't, or if nothing happens, see step 3.
6. Press **Back**, tick **Everything**, take away the tick at **Icons**, and press **Make the kit** again. Keep the file open until the window says what it made. If you stop it, or Figma closes, run it again: it goes on where it was.
7. Look at the memory: Figma menu → **View → Memory usage**. Figma counts only the pages that were open, so open each once if you closed the file in between. If it is under 30 %, run the plugin again with every tick on, and the icons come into the same file. If it is more, make a second file, `Glowyx UI icons`, and there tick Icons alone.

## 3. Look at it

Five minutes are enough:

| Look at | It is right when |
|---|---|
| The notes in the plugin's window | Nothing "could not be made". The notes about modes and pages are normal on the free plan. |
| Figma menu → **View → Memory usage** | It is under 60 %, in each file. If it is more, see below. |
| The page Start | The colours, text styles and shadows are there, and no text is cut. |
| Button | Drag one from **Assets** into an empty frame. It has the properties `variant`, `size`, `state` and `text`, and changes with them. With a longer `text` it grows. |
| That frame | Give it a fill, `core/background`, and under **Appearance** the mode Dark of the collection Colours. The frame and the button turn dark. On the free plan take "Button dark" instead. |
| Card, Dialog, Table | Their lines go all the way round and lie over what is inside. |
| Select list, Tooltip | They have a soft shadow around them, and nothing grey behind them. |
| A variable | Open **Variables** in the bar on the left, and change `core/primary` in the collection Colours. The buttons follow. Undo it. |

**If something is wrong,** write down the component and what you see, and don't publish. It is mended in the code, and the plugin is run again in the same file.

**If it doesn't run at all,** write down which of these it is: Figma refuses `manifest.json`, no window opens, or the window says why it stopped. The menu **Plugins → Development** also opens the console, where Figma writes its errors in red. Copy the first of them.

**If the memory is over 60 %,** though the icons are in a file of their own, make a new file, and in the plugin's window take away the tick at "A dark copy of each component" too. The file is then half as large. It has no dark components on the free plan, and the dark colours are still there as variables.

## 4. Publish it

1. In the open file, press **Share**, then **Publish to Community**, then **Publish**.
2. Fill in:

   | Field | What to put there |
   |---|---|
   | Name | `Glowyx UI: React components, icons and variables` |
   | Description | The text below |
   | Category | The one for design systems or UI kits |
   | Tags | `ui kit`, `design system`, `react`, `components`, `icons` |
   | Thumbnail | `apps/figma/dist/cover.png` |
   | Comments | On |
   | Support contact | `https://github.com/chrisholloway5/glowyx-ui/issues` |

   ```text
   The components of Glowyx UI, a React library, as a Figma kit. It is made from the code, so names, variants, sizes and colours are the same in both.

   • Components with their variants, and with hover, focus and pressed
   • Light and dark
   • Variables for colours, sizes, spaces, corners and type, named as in the code
   • Text styles, shadows, and icons in five styles

   Change the variable core/primary, and everything that uses it follows.

   Guide: https://glowyx-ui.com/docs/figma-kit/
   Components: https://glowyx-ui.com/docs/components/
   Code: https://github.com/chrisholloway5/glowyx-ui

   The code is free for non-commercial use. Some of the small drawings inside the components are from Lucide (lucide.dev, ISC licence).
   ```

   **Don't publish it as it is.** Figma puts every free file under the licence CC BY 4.0: anybody may then use it for anything, commercial work too. That goes against the [licence of Glowyx UI](../LICENSE) from 0.3.1 on. The owner decides first whether the kit may be an exception.

3. Read it through and press **Publish**. Everybody can see the file from then on.
4. If the icons have a file of their own, publish it the same way, as `Glowyx UI icons`. Put the address of each file into the description of the other.
5. Put the address of the components' file into the guide: `COMMUNITY_URL` in `apps/docs/src/guides/figma-kit.tsx`. The sentence there that the plugin hasn't run in Figma yet goes away with that. Take the same one out of `apps/figma/README.md` and out of the beginning of this page, and run `npm run sync`: from then on the roadmap counts the kit as finished.

**On the free plan** the published file has the free form: three pages, and each component once light and once dark. Whoever wants one component with a mode for dark runs the plugin in a file of their own, on a paid plan. So the plugin goes to the release too:

```bash
gh release upload v0.3.0 apps/figma/dist/glowyx-ui-figma-kit.zip
```

## A later version

Do step 1 on the new release, open the same file, and run the plugin in it. It changes what it made and leaves the rest alone. Look at it, then choose **Share → Publish to Community → Publish update**. Whoever has copied the file before keeps the old one, for Figma doesn't change copies.
