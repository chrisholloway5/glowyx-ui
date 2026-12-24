import { PreferenceMatrix } from "glowyx-ui";

export default function PreferenceMatrixSwitches() {
  return (
    <PreferenceMatrix
      label="Devices and what they back up"
      layout="list"
      control="switch"
      className="max-w-sm"
      columns={[
        { id: "photos", label: "Photos" },
        { id: "documents", label: "Documents" },
      ]}
      rows={[
        { id: "phone", label: "Phone", description: "Last seen today" },
        { id: "laptop", label: "Laptop", description: "Last seen on 3 March" },
      ]}
      defaultValue={{ phone: { photos: true }, laptop: { photos: true, documents: true } }}
    />
  );
}
