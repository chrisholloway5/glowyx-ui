import {
  AvatarName,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

const members = [
  { name: "Ana María López", email: "ana@example.com", role: "Owner", online: true },
  { name: "Ben Okafor", email: "ben@example.com", role: "Editor", online: false },
  {
    name: "Wilhelmina Featherstonehaugh-Montgomery",
    email: "wilhelmina.featherstonehaugh@example.com",
    role: "Viewer",
    online: true,
  },
];

export default function AvatarExtrasInATable() {
  return (
    <Table aria-label="Members">
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead>Role</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.email}>
            <TableCell>
              <AvatarName
                name={member.name}
                detail={member.email}
                size="sm"
                mark={member.online && <span className="bg-success" />}
                markLabel="Online"
                className="max-w-44 sm:max-w-96"
              />
            </TableCell>
            <TableCell>{member.role}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
