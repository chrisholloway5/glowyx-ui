import {
  EmailButton,
  EmailButtonRow,
  EmailFrame,
  EmailHeading,
  EmailSection,
  EmailText,
} from "glowyx-ui";

export default function EmailButtonRowExample() {
  return (
    <EmailFrame title="Are you coming on Friday?" className="w-full">
      <EmailSection align="center">
        <EmailHeading>Are you coming on Friday?</EmailHeading>
        <EmailText>We start at seven, in the yard if it stays dry.</EmailText>
        <EmailButtonRow align="center">
          <EmailButton href="https://fernyard.example/rsvp/yes">Yes, I'm coming</EmailButton>
          <EmailButton href="https://fernyard.example/rsvp/no" variant="outline">
            No, not this time
          </EmailButton>
        </EmailButtonRow>
      </EmailSection>
    </EmailFrame>
  );
}
