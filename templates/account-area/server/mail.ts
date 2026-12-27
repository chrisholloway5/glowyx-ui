import type { Mail } from "@/mails/letters";

/** Your mail service. What it is given has a secret in it, so never write it into a log. */
export interface MailService {
  send(mail: Mail): Promise<void>;
}
