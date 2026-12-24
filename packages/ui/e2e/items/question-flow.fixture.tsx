import {
  ChoiceCardTitle,
  FlowActions,
  FlowProgress,
  FlowQuestion,
  FlowQuestionTitle,
  Input,
  QuestionFlow,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ padding: 20 }}>
    <QuestionFlow aria-label="Survey" history onComplete={() => {}} done={<p>Thank you</p>}>
      <FlowProgress />
      <FlowQuestion name="place" required>
        <FlowQuestionTitle>Where do you work?</FlowQuestionTitle>
        <RadioGroup>
          {["Office", "Home", "Train"].map((each) => (
            <RadioCard key={each} value={each}>
              <ChoiceCardTitle>{each}</ChoiceCardTitle>
            </RadioCard>
          ))}
        </RadioGroup>
      </FlowQuestion>
      <FlowQuestion name="name">
        <FlowQuestionTitle>What is your name?</FlowQuestionTitle>
        <Input />
      </FlowQuestion>
      <FlowQuestion name="town">
        <FlowQuestionTitle>Where do you live?</FlowQuestionTitle>
        <Input />
      </FlowQuestion>
      <FlowActions />
    </QuestionFlow>
  </div>,
);
