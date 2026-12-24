import { Card, CardContent, CardDescription, CardHeader, CardTitle, QrCode } from "glowyx-ui";

export default function QrCodeToType() {
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle>Set up your authenticator app</CardTitle>
        <CardDescription>Scan the code, or type the key below it.</CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <QrCode value="JBSWY3DPEHPK3PXP" label="The key as a code" shape="dots" showValue />
      </CardContent>
    </Card>
  );
}
