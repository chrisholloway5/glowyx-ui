import {
  EmailButton,
  EmailColumn,
  EmailColumns,
  EmailFrame,
  EmailHeading,
  EmailImage,
  EmailSection,
  EmailText,
} from "glowyx-ui";

/** Yours is the address of a file: "https://alder.example/loaf.jpg". */
const loaf = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 175 175"><path fill="#e9d8bd" d="M0 0h175v175H0z"/><path fill="#a8703a" d="M28 112c0-34 26-56 60-56s60 22 60 56c0 10-6 16-16 16H44c-10 0-16-6-16-16z"/><path fill="none" stroke="#e9d8bd" stroke-width="6" stroke-linecap="round" d="M66 76l12 24M88 70l10 26M110 76l6 20"/></svg>',
)}`;

export default function EmailColumnsBasic() {
  return (
    <EmailFrame title="Rye is back" className="w-full">
      <EmailSection>
        <EmailColumns widths="third-rest" align="middle">
          <EmailImage src={loaf} alt="A dark loaf with three cuts" width={175} height={175} />
          <EmailColumn>
            <EmailHeading level={2}>Rye is back</EmailHeading>
            <EmailText>From Friday on, baked at four and with you by seven.</EmailText>
            <EmailButton href="https://alder.example/rye">Put one by</EmailButton>
          </EmailColumn>
        </EmailColumns>
      </EmailSection>
    </EmailFrame>
  );
}
