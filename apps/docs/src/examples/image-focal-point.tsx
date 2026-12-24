import { Image } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/kite.jpg". */
const kite = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600"><path fill="#a9cdf0" d="M0 0h1200v600H0z"/><path fill="#fff" opacity=".75" d="M120 130c30-40 90-40 112-8 50-10 80 20 78 48H96c-20-14-6-38 24-40zM620 90c24-32 74-30 90-6 40-6 62 16 60 38H600c-16-10-4-30 20-32z"/><path fill="#7fae6c" d="M0 470c300-70 700-60 1200 10v120H0z"/><path fill="#5d8f52" d="M0 540c400-50 800-30 1200 20v40H0z"/><path fill="none" stroke="#475569" stroke-width="3" d="M1010 210C960 330 900 400 846 446"/><path fill="#e2583e" d="M1010 210l-74-70 60-74 84 66z"/><path fill="#f6b73c" d="M1010 210l-14-144 84 66z"/><circle cx="838" cy="428" r="17" fill="#8a5a3c"/><path fill="#27437a" d="M820 448h36l6 60h-48z"/><path fill="#1d2b45" d="M818 508h16v40h-16zM842 508h16v40h-16z"/></svg>',
)}`;

const shapes = [
  { ratio: "wide", className: "sm:col-span-2" },
  { ratio: 1, className: "" },
  { ratio: "portrait", className: "" },
] as const;

export default function ImageFocalPoint() {
  return (
    <div className="grid w-full max-w-lg items-start gap-4 sm:grid-cols-2">
      {shapes.map(({ ratio, className }) => (
        <Image
          key={ratio}
          src={kite}
          alt="Somebody flies a red kite on a hill"
          ratio={ratio}
          focalPoint={{ x: 0.82, y: 0.5 }}
          className={className}
        />
      ))}
    </div>
  );
}
