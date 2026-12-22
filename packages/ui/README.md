# glowyx-ui

Accessible React components and animated effects, built on [Base UI](https://base-ui.com) and styled with Tailwind CSS. Free and open source under the MIT licence.

**[Documentation](https://chrisholloway5.github.io/glowyx-ui/)** · [Components](https://chrisholloway5.github.io/glowyx-ui/docs/components/button/) · [GitHub](https://github.com/chrisholloway5/glowyx-ui)

> The API may change before 0.1.0.

## Install

```bash
npm install glowyx-ui
```

Glowyx UI needs React 18.2 or later.

## Add the styles

With Tailwind CSS v4, import the theme after Tailwind in your main stylesheet:

```css
@import "tailwindcss";
@import "glowyx-ui/theme.css";
```

Without Tailwind, import the prebuilt stylesheet once, for example in your app's entry file:

```tsx
import "glowyx-ui/styles.css";
```

Dark mode follows the `dark` class on `<html>`.

## Use

```tsx
import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from "glowyx-ui";

export function Welcome() {
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>Get started</DialogTrigger>
      <DialogContent>
        <DialogTitle>Welcome</DialogTitle>
      </DialogContent>
    </Dialog>
  );
}
```

Every component has a live preview, its props and its keyboard support in the [documentation](https://chrisholloway5.github.io/glowyx-ui/).

## Prefer to own the source?

Copy any component into your project with the shadcn CLI instead:

```bash
npx shadcn@latest add https://chrisholloway5.github.io/glowyx-ui/r/button.json
```

## Licence

MIT © chrisholloway5
