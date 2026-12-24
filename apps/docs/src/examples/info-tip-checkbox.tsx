import { Checkbox, Field, FieldLabel, InfoTip, InfoTipLabel } from "glowyx-ui";

export default function InfoTipCheckbox() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Field>
        <InfoTipLabel>
          <FieldLabel>
            <Checkbox defaultChecked />
            Keep me signed in
          </FieldLabel>
          <InfoTip label="About staying signed in">
            For 30 days on this device. Don’t tick it on a computer that others use.
          </InfoTip>
        </InfoTipLabel>
      </Field>
      <Field>
        <InfoTipLabel>
          <FieldLabel>
            <Checkbox />
            Share anonymous usage
          </FieldLabel>
          <InfoTip label="About anonymous usage">
            <p>We count:</p>
            <ul>
              <li>which pages are opened</li>
              <li>how long they take to load</li>
            </ul>
            <p>Never what you write.</p>
          </InfoTip>
        </InfoTipLabel>
      </Field>
    </div>
  );
}
