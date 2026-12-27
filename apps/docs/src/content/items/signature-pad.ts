import type { SignaturePadOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { classNameRow, partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<SignaturePadOwnProps> & PropDocs<{ className: string }> = {
  value: {
    type: "{ type, svg, name? } | null",
    description:
      "The signature, when you keep it yourself. null is none. Without onValueChange the pad only shows it.",
  },
  defaultValue: {
    type: "{ type, svg, name? } | null",
    default: "null",
    description: "The signature at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: Signature | null) => void",
    description:
      "Runs after each stroke, letter and file, and with null when nothing is left that counts.",
  },
  modes: {
    type: '("draw" | "type" | "upload")[]',
    default: '["draw", "type"]',
    description:
      'The ways to sign, the first one open. Keep "type" among them: nobody can draw with a keyboard.',
  },
  name: {
    type: "string",
    description:
      "The name under which a form sends the picture, as a data address. The name of a Field around it comes first.",
  },
  typedName: {
    type: "string",
    description: "The name under which a form sends what was typed.",
  },
  format: {
    type: '"svg" | "png"',
    default: '"svg"',
    description: "What a form sends.",
  },
  penColor: {
    type: "string",
    default: '"currentColor"',
    description:
      "The ink. The default follows the text on the screen and is near black in the picture. Any other is the same in both, so write a colour such as #1d4ed8 and no variable.",
  },
  penWidth: {
    type: "number",
    default: "2.5",
    description: "How wide a line is on average, in pixels.",
  },
  typedFonts: {
    type: "string[]",
    description:
      "The handwriting of a typed name, as font-family. With several, a button changes between them. Default: a script font of the computer.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the area, 140, 180 or 240 pixels, and of the controls.",
  },
  height: { type: "number", description: "Another height of the area, in pixels." },
  variant: {
    ...fieldVariantRow,
    description:
      "A border, a soft fill, or nothing but the line to sign on. A FieldVariantProvider sets it for every field inside.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until somebody has signed, in whatever way.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the pad out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the signature without any buttons, and lets nobody change it.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  actionsRef: {
    type: "Ref<{ toBlob, clear, undo }>",
    description: "Gives these three functions to your own buttons.",
  },
  labels: {
    type: "Partial<SignaturePadLabels>",
    description: "The words, for another language.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts in another order. Default: the ways to sign above the area, with its buttons in the corner.",
  },
  className: classNameRow,
};

export default {
  kind: "component",
  id: "signature-pad",
  title: "Signature Pad",
  description: "Signs by finger, pen or mouse, or by typing a name, and gives a clean picture.",
  category: "forms",
  keywords: ["signature", "e-signature", "sign", "autograph", "draw", "contract", "ink"],
  imports: ["Field", "FieldLabel", "SignaturePad"],
  usage:
    'export function Receipt() {\n  return (\n    <Field name="signature">\n      <FieldLabel>Signature</FieldLabel>\n      <SignaturePad required />\n    </Field>\n  );\n}',
  examples: [
    "signature-pad-basic",
    "signature-pad-type",
    "signature-pad-form",
    "signature-pad-contract",
    "signature-pad-dialog",
  ],
  exampleTitles: {
    "signature-pad-type": "Typed first, in several hands",
    "signature-pad-form": "What the server receives",
    "signature-pad-contract": "On a line, with name and date",
    "signature-pad-dialog": "In a dialog",
  },
  notes: [
    {
      id: "value",
      title: "What you get",
      text: "The value is plain JSON: the way it was signed, the picture as an SVG, and the name if one was typed. The picture is cut to the ink and has no background. Its ink is dark in dark mode too, since it goes onto white paper. A typed name is painted, so it looks the same on a computer without the font. `null` means that nobody has signed: a dot or a tiny stroke doesn't count.",
      code: '{ type: "type", name: "Ada Hill", svg: "<svg …>" }',
    },
    {
      id: "show",
      title: "Show it again",
      text: "Pass the value to a pad with `readOnly`, which draws it in the colour of the text. Elsewhere use an image. Never put the SVG into the page as markup: what reaches your server may come from anybody, and as an image it can't run anything.",
      code: "<SignaturePad readOnly value={signature} />",
    },
    {
      id: "file",
      title: "As a file",
      text: "`actionsRef` gives the picture as a PNG, a JPEG or an SVG of any width, for a download or a PDF.",
      code: 'const pad = useRef<SignaturePadHandle>(null);\n\n<SignaturePad actionsRef={pad} />\n\nconst file = await pad.current?.toBlob("image/png", { width: 1200 });',
    },
    {
      id: "upload",
      title: "From a photo",
      text: 'With `"upload"` among the `modes`, people can choose or drop a photo of a signature on paper. The paper is taken away and the ink stays, also under uneven light. Nothing leaves the browser until you send it.',
      code: '<SignaturePad modes={["draw", "type", "upload"]} />',
    },
    {
      id: "fonts",
      title: "Your own handwriting",
      text: "Without `typedFonts` a typed name takes the script font that the computer has, and looks different from one to the next. For one look everywhere, load a font such as Dancing Script or Caveat and name it. The picture waits for it.",
      code: '<SignaturePad typedFonts={["Caveat", "Dancing Script"]} />',
    },
    {
      id: "law",
      title: "What it proves",
      text: "A picture of a signature shows that somebody signed, and not who. Where that matters, keep the text that was signed, the time and how the person logged in along with it, and ask a lawyer what your contracts need.",
    },
  ],
  props: [
    {
      component: "SignaturePad",
      rows,
      inherits: {
        text: "Also takes any div attribute. ref and every other prop go to the group around it.",
        label: "The group role on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/group_role",
      },
    },
    {
      component:
        "SignaturePadModes, SignaturePadCanvas, SignaturePadType, SignaturePadUpload, SignaturePadActions",
      rows: { className: classNameRow },
      inherits: {
        ...partsNote,
        text: "Each part takes className and any attribute of its element. The three areas show only while their way to sign is chosen, and their children stand in place of the buttons in the corner. More on the attributes in",
        label: "div on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  size: {
    limit: 6100,
    why: "Drawing, typing and uploading are three controls that share one value, one undo and one frame, with a part for each and words for all of it.",
  },
  variants: {
    axes: {
      mode: ["draw", "type", "upload"],
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      state: ["empty", "signed", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { mode: ["upload"], variant: ["plain"] },
        why: "Without a frame nobody sees where to drop a file.",
      },
      {
        when: { mode: ["upload"], state: ["signed"] },
        why: "Once it is there, the picture looks like that of a typed name.",
      },
      {
        when: { mode: ["type", "upload"], state: ["read-only"] },
        why: "To look at, every signature is the same kind of picture.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the ways to sign, to the name while typing, and to the buttons.",
    },
    { keys: "Left Arrow, Right Arrow", action: "Changes between the ways to sign." },
    { keys: "Enter, Space", action: "Takes back a stroke, clears the pad or opens a file." },
  ],
  accessibility:
    "Nobody can draw with a keyboard or a screen reader, so typing a name counts in full and is offered from the start. The pad is a group named by its label, and the drawing area says whether it is empty or signed. Undo, Clear and a picture that was read are said once. After a try to send without a signature the focus goes to the pad, or to the name while typing. While somebody signs, a finger draws and doesn't scroll the page; beside the pad it scrolls.",
  motion: "Nothing moves but the ink, which follows the pen at once.",
  variables: [
    {
      name: "--glowyx-signature-pad-height",
      default: "11.25rem",
      description: "The height of the area to sign in.",
      part: "signature-pad-canvas",
    },
    {
      name: "--glowyx-signature-pad-radius",
      type: "radius",
      default: "var(--glowyx-radius-field, calc(var(--radius) * 0.875))",
      description: "The corner of that area.",
      part: "signature-pad-canvas",
    },
  ],
} as const satisfies Item;
