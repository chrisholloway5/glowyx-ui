import { Image } from "glowyx-ui";

/** A file that broke off after three bytes. */
const broken = "data:image/png;base64,AAAA";

/** Drawn here so that nothing has to be loaded. Yours is a file: fallbackSrc="/no-photo.svg". */
const mug = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path fill="#dfe6f5" d="M0 0h400v400H0z"/><path fill="none" stroke="#47609b" stroke-width="20" d="M262 172h30a38 38 0 0 1 0 76h-30"/><path fill="#5f7cc0" d="M122 142h146v126a30 30 0 0 1-30 30h-86a30 30 0 0 1-30-30z"/><ellipse cx="195" cy="142" rx="73" ry="16" fill="#47609b"/></svg>',
)}`;

export default function ImageBroken() {
  return (
    <ul className="grid w-full max-w-2xl gap-6 text-sm sm:grid-cols-3">
      <li>
        <Image src={broken} alt="The oak table, from above" ratio={1} />
        <p className="mt-2">A drawing</p>
      </li>
      <li>
        <Image src={broken} fallbackSrc={mug} alt="A blue mug" ratio={1} />
        <p className="mt-2">Another picture</p>
      </li>
      <li>
        <Image
          src={broken}
          alt="The wall lamp, lit"
          ratio={1}
          fallback={<span className="px-4 text-center">Photo on its way</span>}
        />
        <p className="mt-2">Words of your own</p>
      </li>
    </ul>
  );
}
