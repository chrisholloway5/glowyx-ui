import { AvatarUpload, Field, FieldDescription, FieldLabel } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const logo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><path fill="#14532d" d="M0 0h96v96H0z"/><path fill="#bbf7d0" d="M48 18c18 12 24 30 0 60-24-30-18-48 0-60z"/><path d="M48 34v44" stroke="#14532d" stroke-width="4" stroke-linecap="round"/></svg>',
)}`;

export default function AvatarUploadCompanyLogo() {
  return (
    <Field className="max-w-md">
      <FieldLabel>Company logo</FieldLabel>
      <AvatarUpload
        personName="Fernhill Nursery"
        src={logo}
        shape="square"
        size="xl"
        layout="beside"
        crop={false}
        maxSize={2_000_000}
        labels={{ choose: "Choose a logo", remove: "Remove logo" }}
      />
      <FieldDescription>A square PNG, JPEG or WebP file of up to 2 MB.</FieldDescription>
    </Field>
  );
}
