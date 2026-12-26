import { Texture } from "glowyx-ui";

export default function TextureGradient() {
  return (
    <div className="relative isolate flex min-h-80 w-full flex-col justify-end rounded-lg bg-linear-to-br from-[#1d2f8f] via-[#3b2a78] to-[#7c2c3e] p-8 text-white">
      <Texture strength="strong" />
      <p className="font-extrabold font-stretch-expanded text-3xl tracking-tight">Night radio</p>
      <p className="mt-2 max-w-sm text-white/85">
        Two hours without a word, every Thursday from eleven.
      </p>
    </div>
  );
}
