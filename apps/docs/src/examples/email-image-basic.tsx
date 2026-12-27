import { EmailFrame, EmailHeading, EmailImage, EmailSection, EmailText } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. In a mail it is an address: "https://alder.example/loaf.jpg". */
const loaf = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600"><path fill="#e8d9c3" d="M0 0h1200v600H0z"/><path fill="#b98a5b" d="M0 430h1200v170H0z"/><ellipse cx="600" cy="452" rx="400" ry="30" fill="#8a6238"/><path fill="#7a4a22" d="M230 420c0-170 170-250 370-250s370 80 370 250c0 26-20 40-46 40H276c-26 0-46-14-46-40z"/><path fill="#a56a35" d="M262 404c10-134 158-204 338-204s328 70 338 204c-80-44-200-66-338-66s-258 22-338 66z"/><path stroke="#f0dcbd" stroke-width="16" stroke-linecap="round" d="M430 250l40 84M560 226l28 92M690 232l16 90M814 268l-2 80"/></svg>',
)}`;

export default function EmailImageBasic() {
  return (
    <EmailFrame title="New this week" className="w-full">
      <EmailSection padding="none">
        <EmailImage
          src={loaf}
          alt="A loaf of rye with four cuts in its crust"
          width={600}
          height={300}
          rounded={false}
          space={0}
        />
      </EmailSection>
      <EmailSection>
        <EmailHeading>New this week: rye with caraway</EmailHeading>
        <EmailText>It rests for two days before it goes into the oven.</EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
