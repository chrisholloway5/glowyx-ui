import { AspectRatio } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const dunes = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#bae6fd"/><circle cx="850" cy="220" r="80" fill="#fef9c3"/><path d="M0 460q300-160 620 0t580-40v380H0z" fill="#fbbf24"/><path d="M0 600q340-170 700-20t500-60v280H0z" fill="#d97706"/><path d="M0 720q400-120 760-10t440-30v120H0z" fill="#92400e"/></svg>',
)}`;

export default function AspectRatioByScreenWidth() {
  return (
    <AspectRatio
      ratio={{ base: "square", md: "wide" }}
      position={{ base: "70% 50%", md: "50% 30%" }}
    >
      {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
      <img src={dunes} alt="Sand dunes under a pale sun" />
    </AspectRatio>
  );
}
