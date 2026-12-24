import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  InfoTip,
  InfoTipLabel,
  Input,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const many = Array.from({ length: 60 }, (_, i) => `Line ${i + 1} of a long explanation.`);

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ padding: "8rem 2rem 60rem" }}>
    <Field className="plain">
      <InfoTipLabel>
        <FieldLabel>Tax number</FieldLabel>
        <InfoTip label="About the tax number">Eleven digits.</InfoTip>
      </InfoTipLabel>
      <Input />
    </Field>
    <Field className="linked">
      <InfoTipLabel>
        <FieldLabel>Secret</FieldLabel>
        <InfoTip label="About the secret">
          We sign with it. <a href="#more">More</a>
        </InfoTip>
      </InfoTipLabel>
      <Input />
    </Field>
    <p className="last">Last line</p>
    <InfoTip label="About it all">
      {many.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </InfoTip>
    <Field className="narrow" style={{ display: "block" }}>
      <InfoTipLabel>
        <FieldLabel>Name of the company as it is registered</FieldLabel>
        <InfoTip label="About the name">As in the register.</InfoTip>
      </InfoTipLabel>
    </Field>
    <Dialog>
      <DialogTrigger>Edit</DialogTrigger>
      <DialogContent>
        <DialogTitle>Company</DialogTitle>
        <InfoTipLabel>
          <span>Size</span>
          <InfoTip label="About the size">Heads, not hours.</InfoTip>
        </InfoTipLabel>
      </DialogContent>
    </Dialog>
  </div>,
);
