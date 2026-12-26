import { Texture } from "glowyx-ui";

export default function TexturePaperNote() {
  return (
    <div className="relative isolate w-full max-w-sm -rotate-1 rounded-sm bg-[#f3ead8] p-8 text-[#3b3226] shadow-lg">
      <Texture variant="paper" strength="strong" />
      <p className="font-semibold text-lg">Back at two</p>
      <p className="mt-3 leading-7">
        The key is with Mrs Okafor at number nine. The bread is for you, the cat has already had
        breakfast, whatever she says.
      </p>
      <p className="mt-4 text-end italic">Nell</p>
    </div>
  );
}
