import {
  Field,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

const currencies = { EUR: "EUR", GBP: "GBP", JPY: "JPY" };

export default function InputGroupWithSelect() {
  return (
    <Field name="amount" className="w-full max-w-sm">
      <FieldLabel>Amount</FieldLabel>
      <InputGroup>
        <InputGroupInput inputMode="decimal" placeholder="0.00" className="tabular-nums" />
        <InputGroupAddon align="end">
          <Select name="currency" items={currencies} defaultValue="EUR">
            <SelectTrigger aria-label="Currency">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(currencies).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  );
}
