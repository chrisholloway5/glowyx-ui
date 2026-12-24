import { AppStoreButton } from "glowyx-ui";

// Put the badge that a shop gives you here, unchanged.
const badge = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 44">
    <rect width="150" height="44" rx="6" fill="#0f5132"/>
    <circle cx="24" cy="22" r="9" fill="none" stroke="#fff" stroke-width="3"/>
    <text x="44" y="28" font-family="sans-serif" font-size="16" fill="#fff">Your badge</text>
  </svg>`,
)}`;

export default function AppStoreButtonYourBadge() {
  return (
    <AppStoreButton href="#app" title="Android">
      {/* biome-ignore lint/performance/noImgElement: a badge is a small picture as its owner gives it. */}
      <img src={badge} alt="Get our app" width={150} height={44} />
    </AppStoreButton>
  );
}
