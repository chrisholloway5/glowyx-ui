import { Message, MessageContent } from "glowyx-ui";

export default function MessageBasic() {
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>
          I have two hours in Porto between trains. What can I see on foot from São Bento?
        </MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          Start inside the station: its hall has some 20,000 painted tiles. Then walk down Rua das
          Flores to the river, about ten minutes, and cross the lower deck of the Dom Luís bridge.
          The view back over the old town is the best one, and you are at the platform again in
          twenty minutes.
        </MessageContent>
      </Message>
    </div>
  );
}
