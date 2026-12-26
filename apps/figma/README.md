# Glowyx UI for Figma

This folder holds a Figma plugin that draws the Glowyx UI kit into a Figma file: variables, text styles, shadows, icons, and the components with their variants, light and dark. Everything has the name that it has in the code.

## Make the kit

You need Figma's desktop app. In the browser, Figma can't open a plugin from your disk.

1. Unpack the folder, and keep `manifest.json`, `code.js` and `ui.html` together.
2. In Figma, open a new, empty design file.
3. In the menu, choose Plugins, Development, Import new plugin from manifest. Take `manifest.json`.
4. Choose Plugins, Development, Glowyx UI kit.
5. Press Make the kit. All of it takes a while. You can stop, and go on later by running it again.

The plugin has no access to the network, and changes only the open file.

## Work with it

- **Place a component:** open Assets, search for its name, and drag it out. Its properties are the props of the code, such as `variant` and `size`. Hover, focus and pressed are values of `state`.
- **Light and dark:** choose the mode of the collection Colours on a frame or a page. On Figma's free plan a collection has only one mode, so each component is there twice, and the dark one ends in "dark".
- **Your own colours:** change a variable in the collection Colours, such as `core/primary`, and everything that uses it follows. Corners, spaces and fonts work the same way.
- **An icon:** search for its name. The five styles are its variants.
- **What a component is for** is in its description, with a link to its page in the docs. If a set doesn't have each combination of its variants, the description says so.

## A new version

Run the plugin of the new version in the same file. It changes what it made before, and what you placed in your designs stays connected and follows. It leaves alone what you drew yourself. If you changed a variable of the kit, it goes back to the library's value, so change it again afterwards.

## If something is wrong

- **Figma says that the file is running out of memory:** draw the icons into a file of their own, for there are thousands. If that isn't enough on the free plan, take away the tick at "A dark copy of each component" too.
- **A font is missing:** the components use Inter, JetBrains Mono and Source Serif 4, which Figma has. If one can't be loaded, the plugin takes Inter and says so.
- **Anything else:** https://github.com/chrisholloway5/glowyx-ui/issues

The guide: https://glowyx-ui.com/docs/figma-kit/

Glowyx UI is free under the MIT licence. Some of the small drawings inside the components are from Lucide, https://lucide.dev, under the ISC licence. Both are in `LICENSES.txt`.
