/** The sides of the picture that is sent, in pixels. It is never shown larger than half of that. */
const SIDE = 256;

/**
 * Draws a picture anew, small and square. That is enough for a face, and it leaves out what a phone writes into its
 * pictures besides: the place where they were taken, for one.
 */
export async function smallPicture(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const side = Math.min(picture.width, picture.height);
  const [x, y] = [(picture.width - side) / 2, (picture.height - side) / 2];
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can’t draw.");
  // A picture without a ground would get a black one.
  context.fillStyle = "white";
  context.fillRect(0, 0, SIDE, SIDE);
  context.drawImage(picture, x, y, side, side, 0, 0, SIDE, SIDE);
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.86);
}
