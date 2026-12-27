import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger, QuickExit } from "glowyx-ui";

const exit = <QuickExit href="https://weather.example.org/" />;

export const Plain = () => (
  <>
    {exit}
    <p>Something private</p>
  </>
);

export const WithDialog = () => (
  <>
    {exit}
    <Dialog>
      <DialogTrigger render={<Button />}>Write to us</DialogTrigger>
      <DialogContent>
        <DialogTitle>Your message</DialogTitle>
        <input aria-label="Message" />
      </DialogContent>
    </Dialog>
  </>
);
