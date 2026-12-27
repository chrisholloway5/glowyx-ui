# Glowyx UI for Figma

This folder holds a Figma plugin that draws the Glowyx UI kit into a Figma file: variables, text styles, shadows, icons, and the components with their variants, light and dark. They have the names that they have in the code.

**It is new, and hasn't run in Figma itself yet.** It was tested in a stand-in that refuses what Figma refuses. So begin with one category, look at it, and then make the rest. If something fails, please write to us: the address is at the end.

## Make the kit

You need Figma's desktop app. In the browser, Figma can't open a plugin from your disk.

1. Unpack the folder to a place where it can stay. Figma opens the plugin from there each time, and needs `manifest.json`, `code.js` and `ui.html` side by side.
2. In Figma, open a new, empty design file.
3. Open the Figma menu at the top left, and choose Plugins, Development, Import new plugin from manifest. Take `manifest.json` from the folder. You do this only once.
4. In the same menu, choose Plugins, Development, Glowyx UI kit. A window opens.
5. For a first look, take away the tick at Everything, set the one at Overlays, and press Make the kit. The window says what it made.
6. Press Back, tick Everything, and press Make the kit again. What is there already stays. All of it takes a while. You can stop, and go on later by running it again.

The plugin has no access to the network, and changes only the open file.

## Work with it

- **Place a component:** open Assets, search for its name, and drag it out. Its properties are the props of the code, such as `variant` and `size`. Hover, focus and pressed are values of `state`.
- **Change its words:** in many components they are properties too, such as `title` or `label`. All others you change on the layer itself, with a double click.
- **Light and dark:** select a frame, and under Appearance choose the mode Dark of the collection Colours. With nothing selected, you choose it for the whole page. On Figma's free plan a collection has only one mode, so each component is there twice, and the dark one ends in "dark".
- **Your own colours:** open Variables in the bar on the left, and change one in the collection Colours, such as `core/primary`. Then everything that uses it follows. Corners, spaces and fonts work the same way.
- **An icon:** search for its name. The five styles are its variants.
- **What a component is for** is in its description, with a link to its page in the docs. If a set doesn't have each combination of its variants, the description says so.

## A new version

Run the plugin of the new version in the same file. It changes what it made before, and what you placed in your designs stays connected and follows. It leaves alone what you drew yourself. If you changed a variable of the kit, it goes back to the library's value, so change it again afterwards.

## If something is wrong

- **Figma says that the file is running out of memory:** draw the icons into a file of their own, for there are thousands. If that isn't enough on the free plan, take away the tick at "A dark copy of each component" too.
- **A font is missing:** the components use Inter, JetBrains Mono and Source Serif 4, which Figma has. If one can't be loaded, the plugin takes Inter and says so.
- **Anything else:** https://github.com/chrisholloway5/glowyx-ui/issues

The guide: https://glowyx-ui.com/docs/figma-kit/

Glowyx UI, and so this kit, is free for non-commercial use, under the PolyForm Noncommercial License 1.0.0. Commercial use needs a licence: https://glowyx-ui.com/docs/pricing/. Some of the small drawings inside the components are from Lucide, https://lucide.dev, under the ISC licence. Both are in `LICENSES.txt`.
