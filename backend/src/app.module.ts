import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { FilesModule } from './files/files.module';
import { RegistryModule } from './registry/registry.module';
import { DocumentsModule } from './documents/documents.module';
import { RBACModule } from './rbac/rbac.module';
import { AuthModule } from './auth/auth.module';
import { AuditLogModule } from './audit/audit.module';
import { AdminModule } from './admin/admin.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotificationModule } from './notification/notification.module';
import { SignatureModule } from './signature/signature.module';
import { DraftsModule } from './drafts/drafts.module';
import { BookmarksModule } from './bookmarks/bookmarks.module';
import { CasesModule } from './cases/cases.module';

@Module({
  imports: [
    PrismaModule,
    UsersModule,
    FilesModule,
    RegistryModule,
    DocumentsModule,
    RBACModule,
    AuthModule,
    AuditLogModule,
    AdminModule,
    DashboardModule,
    NotificationModule,
    SignatureModule,
    DraftsModule,
    BookmarksModule,
    CasesModule,
  ],
})
export class AppModule {}
