import { Controller, Post, Get, Body, Param, Req, UseGuards, ForbiddenException, BadRequestException } from '@nestjs/common';
import { SignatureService } from './signature.service';
import { AuthGuard } from '../auth/auth.guard';
import { SignatureType } from '@prisma/client';

@Controller('signature')
@UseGuards(AuthGuard)
export class SignatureController {
  constructor(private readonly signatureService: SignatureService) {}

  @Post('initiate')
  async initiateSign(@Body() body: { documentId: string }, @Req() req: any) {
    if (!this.hasPermission(req.user, 'DIGITAL_SIGN')) {
      throw new ForbiddenException('You do not have permission to digitally sign documents.');
    }
    if (!body.documentId) {
      throw new BadRequestException('documentId is required');
    }
    return this.signatureService.initiateSign(body.documentId, req.user.id);
  }

  @Post('complete')
  async completeSign(
    @Body() body: { documentId: string; signedHash: string; certificateInfo: any; signatureType: string },
    @Req() req: any,
  ) {
    if (!this.hasPermission(req.user, 'DIGITAL_SIGN')) {
      throw new ForbiddenException('You do not have permission to digitally sign documents.');
    }
    if (!body.documentId || !body.signedHash || !body.signatureType) {
      throw new BadRequestException('documentId, signedHash, and signatureType are required');
    }
    
    // Only allow mapped DB enums
    const type: SignatureType = body.signatureType === 'DSC' ? SignatureType.DSC : SignatureType.ESIGN;

    return this.signatureService.completeSign(
      body.documentId,
      body.signedHash,
      body.certificateInfo,
      type,
      req.user.id
    );
  }

  @Get('verify/:documentId')
  async verifySignature(@Param('documentId') documentId: string, @Req() req: any) {
    if (!this.hasPermission(req.user, 'VIEW_FILE')) {
      throw new ForbiddenException('You do not have permission to view this.');
    }
    return this.signatureService.verifySignature(documentId, req.user.id);
  }

  @Get('list/:documentId')
  async getSignatures(@Param('documentId') documentId: string, @Req() req: any) {
    if (!this.hasPermission(req.user, 'VIEW_FILE')) {
        throw new ForbiddenException('You do not have permission to view signatures.');
    }
    return this.signatureService.getSignatures(documentId);
  }

  private hasPermission(user: any, permissionName: string): boolean {
    if (!user || !user.role || !user.role.permissions) return false;
    return user.role.permissions.some((p: any) => p.permission.name === permissionName);
  }
}
