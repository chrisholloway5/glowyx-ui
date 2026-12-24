import type { AvatarUploadOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AvatarUploadOwnProps> = {
  personName: {
    type: "string",
    required: true,
    description:
      "Whose picture it is, or which company's: for the button's name, and for the initials while there is no picture.",
  },
  src: { type: "string | null", description: "The address of the picture there is now." },
  value: {
    type: "File | null | undefined",
    description:
      "What somebody chose: a file, null once they removed the picture, and undefined while nothing has changed. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "File | null",
    description: "The value at first, when you don't control it.",
  },
  onValueChange: {
    type: "(value: File | null | undefined) => void",
    description:
      "Called with a file, with null for a removed picture, and with undefined when the removal is undone.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description: "A circle for people, a square for companies, teams and apps.",
  },
  size: { type: '"lg" | "xl" | "2xl"', default: '"2xl"', description: "48, 64 or 96px." },
  layout: {
    type: '"badge" | "beside"',
    default: '"badge"',
    description:
      "The picture as the button, with a camera in its corner, or buttons with words next to it.",
  },
  crop: {
    type: "boolean",
    default: "true",
    description:
      "Whether people cut the picture to its shape first. Without it the file stays as it was chosen.",
  },
  output: {
    type: "{ width?: number; type?: string; quality?: number }",
    default: '{ width: 512, type: "image/webp" }',
    description:
      "How the cropped file is written. width is the most pixels: a smaller part isn't enlarged.",
  },
  accept: {
    type: "string",
    default: '"image/png,image/jpeg,image/webp"',
    description: "What may be chosen, as an input says it.",
  },
  maxSize: {
    type: "number",
    default: "10_000_000",
    description: "The most bytes the chosen file may have.",
  },
  onUpload: {
    type: "(file: File, { signal, onProgress }) => Promise<{ src?: string } | void>",
    description:
      "Sends the file at once. The new picture shows meanwhile; when the promise rejects, the old one comes back with a button to try again. onProgress takes a number from 0 to 1.",
  },
  name: {
    type: "string",
    description:
      "The name in a form's data. It gets the file, an empty text once the picture was removed, and nothing while it is unchanged. With onUpload it gets the address that this gave back.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether there has to be a picture.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be pressed or dropped.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the picture without a way to change it.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong. A Field around it does so by itself.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's own language",
    description: "For the limit in the message about a large file.",
  },
  labels: {
    type: "Partial<AvatarUploadLabels>",
    description:
      "Every word of it, for another language: picture, change, add, choose, crop, remove, undo, cancelUpload, retry, cropTitle, cropDescription, save, cancel, close, cropper, chosen, removed, uploading, uploaded, wrongType, tooLarge, empty, unreadable and failed. picture, change and add are functions of the name, and failed is one of what onUpload rejected with.",
  },
};

export default {
  kind: "component",
  id: "avatar-upload",
  title: "Avatar Upload",
  description: "Shows a profile picture and lets its owner choose, crop, replace or remove it.",
  category: "media",
  keywords: [
    "profile picture",
    "profile photo",
    "photo upload",
    "logo upload",
    "image picker",
    "change avatar",
    "crop",
  ],
  imports: ["AvatarUpload"],
  usage: `export function Picture({ onPicture }: { onPicture: (file: File | null | undefined) => void }) {
  return <AvatarUpload personName="Ada Lovelace" src="/ada.jpg" onValueChange={onPicture} />;
}`,
  clientUsage: true,
  examples: [
    "avatar-upload-profile",
    "avatar-upload-company-logo",
    "avatar-upload-in-a-form",
    "avatar-upload-upload",
  ],
  exampleTitles: {
    "avatar-upload-profile": "A profile picture",
    "avatar-upload-company-logo": "A company's logo",
    "avatar-upload-in-a-form": "In a form",
    "avatar-upload-upload": "Sent at once",
  },
  props: [{ component: "AvatarUpload", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      layout: ["badge", "beside"],
      shape: ["circle", "square"],
      size: ["lg", "xl", "2xl"],
      state: ["empty", "filled", "uploading", "error", "disabled"],
    },
    except: [
      {
        when: { layout: ["beside"], state: ["disabled"], size: ["lg", "xl"] },
        why: "Only the buttons are dimmed there, and they are the same at every size.",
      },
    ],
  },
  notes: [
    {
      id: "saving",
      title: "Unchanged, removed or new",
      text: "The value says what to do with the picture you have: `undefined` leaves it, `null` deletes it, a file takes its place. Once you have saved it, pass the new address as `src` and set the value back to `undefined`.",
      code: `const [picture, setPicture] = useState<File | null | undefined>();

async function save() {
  if (picture === undefined) return;
  const next = picture ? await sendPicture(picture) : await deletePicture();
  setSrc(next);
  setPicture(undefined);
}

return <AvatarUpload personName={name} src={src} value={picture} onValueChange={setPicture} />;`,
    },
    {
      id: "in-a-form",
      title: "Sending it with a form",
      text: 'With a `name`, or in a Field with one, `new FormData(form)` holds the picture as a file. A form that the browser sends by itself needs `encType="multipart/form-data"`, as for every file. In `onFormSubmit` of Form the value is only the file\'s name: read the FormData there.',
    },
    {
      id: "sent-at-once",
      title: "Sent at once",
      text: "With `onUpload` a picture is sent as soon as it is chosen, and `onValueChange` is called when it has arrived. Pass the `signal` to `fetch`: it stops the upload when somebody calls it off, chooses another file or leaves. A removal isn't sent by `onUpload`: `onValueChange` tells you with `null`, and as you delete the picture then, there is no button to undo it.",
    },
    {
      id: "checks",
      title: "What is checked",
      text: "A file is refused when it is too large, empty or of another type, and also when the browser can't read it as a picture, whatever its name says. That spares people a wait, but anybody can go around it: check the file again on your server.",
    },
    {
      id: "crop-again",
      title: "Cropping the present picture",
      text: "“Crop” is offered for a file that was just chosen, which is cut anew from the whole of it, and for a `src` on your own site. A browser doesn't let a page read pictures of other sites, so for those there is only a new one.",
    },
  ],
  keyboard: [
    {
      keys: "Space or Enter",
      action: "On the picture, opens the menu, or the choice of a file while there is no picture.",
    },
    { keys: "Arrow keys", action: "Move through the menu, and move the picture in the crop." },
    { keys: "Escape", action: "Closes the menu, or the crop without a change." },
    { keys: "Ctrl + V", action: "While the focus is inside, takes a picture from the clipboard." },
  ],
  accessibility:
    "The whole picture is the button, named “Change picture of Ada Lovelace”; the camera in its corner is only the sign for it. The beside layout has buttons with words. After the crop the focus is back where it began. That a picture was chosen, is being sent, has arrived or was refused is announced, and an error stays there as text that belongs to the button. Dropping and pasting a file are extras: the button does it all.",
  motion:
    "The ring fills as the upload goes on, and turns while nobody knows how far it is. With reduced motion it doesn't turn.",
  size: {
    limit: 6000,
    why: "The menu, the crop, the checks, the upload with its failures and the file in a form are one job here, and so are all their words.",
  },
} as const satisfies Item;
