import {
  EmailColumn,
  EmailColumns,
  EmailFrame,
  EmailHeading,
  EmailImage,
  EmailSection,
  EmailText,
} from "glowyx-ui";

/** Yours is the address of a file: "https://fernyard.example/yard.jpg". */
const yard = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 263 180"><path fill="#cfe3dc" d="M0 0h263v180H0z"/><path fill="#5f8f7b" d="M0 130c60-30 110-8 160-20s70-20 103-10v80H0z"/><path fill="#fff6d8" d="M206 28a20 20 0 1 1 0 40 20 20 0 0 1 0-40z"/><path fill="#33564a" d="M58 60h10v78H58zM40 60c0-18 10-30 23-30s23 12 23 30-10 26-23 26-23-8-23-26z"/></svg>',
)}`;

export default function EmailColumnsPictureFirst() {
  return (
    <EmailFrame title="The yard opens again" className="w-full">
      <EmailSection>
        <EmailColumns first="end">
          <EmailColumn>
            <EmailHeading level={2}>The yard opens again</EmailHeading>
            <EmailText>Every evening until September, with music on Fridays.</EmailText>
          </EmailColumn>
          <EmailImage src={yard} alt="A tree on a hill in the sun" width={263} height={180} />
        </EmailColumns>
      </EmailSection>
    </EmailFrame>
  );
}
