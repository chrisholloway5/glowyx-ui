import { EmailAvatarRow, EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";

const people = [
  "Ines Marlow",
  "Marta Quill",
  "Jonas Reed",
  "Ola Berg",
  "Pia Lund",
  "Sam Ito",
  "Noor Haddad",
].map((name) => ({ name }));

export default function EmailImagePeople() {
  return (
    <EmailFrame title="Friday's walk" className="w-full">
      <EmailSection>
        <EmailHeading>Seven of you are coming</EmailHeading>
        <EmailAvatarRow people={people} />
        <EmailText>We meet at the old lock at nine. Bring something to drink.</EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
