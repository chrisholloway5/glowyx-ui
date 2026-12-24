import { Field, FieldLabel, InfoTip, InfoTipLabel, Input } from "glowyx-ui";

export default function InfoTipLink() {
  return (
    <Field className="w-full max-w-sm">
      <InfoTipLabel>
        <FieldLabel>Webhook secret</FieldLabel>
        <InfoTip label="About the webhook secret" side="right">
          <p>We sign each request with it, so that your server can tell ours from others.</p>
          <p>
            <a href="#signatures">How to check a signature</a>
          </p>
        </InfoTip>
      </InfoTipLabel>
      <Input defaultValue="wh_4f81c02e" className="font-mono" spellCheck={false} />
    </Field>
  );
}
