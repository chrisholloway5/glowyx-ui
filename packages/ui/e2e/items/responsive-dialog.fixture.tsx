import {
  Button,
  Input,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  type ResponsiveDialogProps,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "glowyx-ui";

function Profile(props: Omit<ResponsiveDialogProps, "children">) {
  return (
    <ResponsiveDialog {...props}>
      <ResponsiveDialogTrigger render={<Button />}>Edit profile</ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Your profile</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Input aria-label="Name" />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose render={<Button variant="outline" />}>
            Cancel
          </ResponsiveDialogClose>
          <ResponsiveDialogClose render={<Button />}>Save</ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

export const Closed = () => <Profile />;
export const Open = () => <Profile defaultOpen />;
