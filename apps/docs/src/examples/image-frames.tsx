import { Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const chair = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><path fill="#fff" d="M0 0h600v600H0z"/><ellipse cx="300" cy="494" rx="150" ry="14" fill="#e9ecf2"/><path fill="none" stroke="#b98553" stroke-width="16" stroke-linecap="round" d="M226 372l-32 116M374 372l32 116M250 372l-8 104M350 372l8 104"/><path fill="#e06c4f" d="M206 128c0-20 188-20 188 0l-12 168H218z"/><path fill="#c65539" d="M196 304c60-16 148-16 208 0l14 58c-70 20-166 20-236 0z"/></svg>',
)}`;
const night = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><defs><radialGradient id="g" cx=".7" cy=".25" r="1"><stop stop-color="#7c8cf0"/><stop offset=".5" stop-color="#3b3f94"/><stop offset="1" stop-color="#15173d"/></radialGradient></defs><path fill="url(#g)" d="M0 0h600v600H0z"/><circle cx="420" cy="150" r="46" fill="#f4f1ff"/><path fill="#22265e" d="M0 430l130-150 110 120 120-190 240 270v120H0z"/><path fill="#121433" d="M0 520l190-110 170 90 240-120v220H0z"/></svg>',
)}`;

export default function ImageFrames() {
  return (
    <div className="grid w-full max-w-lg gap-8 sm:grid-cols-2">
      <Image src={chair} alt="An orange chair with wooden legs" ratio={1} frame="line" />
      <Image src={night} alt="The moon over dark mountains" ratio={1} frame="glow" />
    </div>
  );
}
