import {
  Message,
  MessageActionCopy,
  MessageActions,
  MessageContent,
  MessageFooter,
} from "glowyx-ui";

const steps = [
  { name: "Prove", text: "Let the dough stand for an hour, until it has doubled." },
  { name: "Shape", text: "Fold it three times and press the air out." },
  { name: "Bake", text: "220 degrees, 35 minutes, with a bowl of water below." },
];

const plain = steps.map(({ name, text }) => `${name}: ${text}`).join("\n");
const html = `<ol>${steps.map(({ name, text }) => `<li><b>${name}</b>: ${text}</li>`).join("")}</ol>`;

export default function MessageActionsCopyFormatted() {
  return (
    <div className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent>
          <ol className="list-decimal space-y-1 ps-5">
            {steps.map(({ name, text }) => (
              <li key={name}>
                <strong className="font-semibold">{name}</strong>: {text}
              </li>
            ))}
          </ol>
        </MessageContent>
        <MessageFooter className="-ms-2">
          <MessageActions>
            <MessageActionCopy text={plain} html={html} />
          </MessageActions>
        </MessageFooter>
      </Message>
    </div>
  );
}
