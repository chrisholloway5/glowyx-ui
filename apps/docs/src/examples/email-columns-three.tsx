import {
  EmailColumn,
  EmailColumns,
  EmailFrame,
  EmailHeading,
  EmailSection,
  EmailText,
} from "glowyx-ui";

const figures = [
  ["1,204", "people read it"],
  ["318", "wrote back"],
  ["12", "new on the list"],
] as const;

export default function EmailColumnsThree() {
  return (
    <EmailFrame title="Your letter in May" className="w-full">
      <EmailSection>
        <EmailHeading>Your letter in May</EmailHeading>
        <EmailColumns widths="thirds">
          {figures.map(([figure, what]) => (
            <EmailColumn key={what} tone="muted" align="center">
              <EmailText size="lg" space={0} style={{ fontWeight: 600 }}>
                {figure}
              </EmailText>
              <EmailText size="sm" tone="muted">
                {what}
              </EmailText>
            </EmailColumn>
          ))}
        </EmailColumns>
      </EmailSection>
    </EmailFrame>
  );
}
