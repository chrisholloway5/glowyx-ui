import { EmailFrame, EmailHeading, EmailLink, EmailList, EmailSection, EmailText } from "glowyx-ui";

export default function EmailTextRightToLeft() {
  return (
    <EmailFrame title="طلبك في الطريق" lang="ar" dir="rtl" className="w-full">
      <EmailSection>
        <EmailHeading>طلبك في الطريق</EmailHeading>
        <EmailText>يصل يوم الجمعة قبل الظهر:</EmailText>
        <EmailList items={["رغيفان من خبز الجاودار", "علبة شاي"]} />
        <EmailText>
          <EmailLink href="https://alder.example/ar/orders/2041">تتبع الطلب</EmailLink>
        </EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
