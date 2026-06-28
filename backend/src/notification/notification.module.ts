import { Global, Module } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { AuthModule } from '../auth/auth.module';
import { MailService } from '../utils/mail.service';

@Global() // Make NotificationService available everywhere
@Module({
  imports: [AuthModule],
  controllers: [NotificationController],
  providers: [NotificationService, MailService],
  exports: [NotificationService, MailService],
})
export class NotificationModule {}
