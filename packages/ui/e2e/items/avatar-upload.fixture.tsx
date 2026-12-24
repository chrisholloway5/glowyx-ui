// One in a form, whose server the test plays.
import { AvatarUpload, type AvatarUploadProps } from "glowyx-ui";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
const root = createRoot(document.getElementById("root")!);
flushSync(() => root.render(<p>Nobody yet</p>));

const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><path fill="#00f" d="M0 0h300v300H0z"/></svg>',
)}`;

Object.assign(window, {
  showUpload: (props: Partial<AvatarUploadProps> = {}, isSent = false) =>
    root.render(
      <form style={{ padding: 40 }}>
        <AvatarUpload
          personName="Ada Lovelace"
          name="picture"
          src={portrait}
          onUpload={
            isSent
              ? () =>
                  new Promise((_done, fail) => {
                    window.refuseUpload = () => fail(new Error("offline"));
                  })
              : undefined
          }
          {...props}
        />
      </form>,
    ),
  /** What the form sends: of a picture its name, type, width and the colour of its middle. */
  sentPicture: async () => {
    const all = new FormData(document.forms[0]).getAll("picture");
    const [file] = all;
    if (!(file instanceof File)) return all;
    const bitmap = await createImageBitmap(file);
    const canvas = new OffscreenCanvas(1, 1);
    const context = canvas.getContext("2d");
    context?.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    const [red = 0, green = 0, blue = 0] = context?.getImageData(0, 0, 1, 1).data ?? [];
    const color = red > 200 ? "red" : green > 200 ? "green" : blue > 200 ? "blue" : "none";
    return [file.name, file.type, bitmap.width, bitmap.height, color];
  },
});

declare global {
  interface Window {
    refuseUpload: () => void;
  }
}
