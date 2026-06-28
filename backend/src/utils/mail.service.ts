import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendEmail(to: string, subject: string, body: string) {
    // In a real establishing setting, we would use Nodemailer or a Gov-Email Gateway
    // For this environment, we simulate by logging to the secure terminal
    this.logger.log(`
      --------------------------------------------------
      SECURE EMAIL DISPATCH
      To: ${to}
      Subject: [E-OFFICE] ${subject}
      
      Dear Official,
      
      ${body}
      
      This is an automated alert from the E-Office System.
      Please log in to your dashboard for further actions.
      --------------------------------------------------
    `);
    return true;
  }
}
