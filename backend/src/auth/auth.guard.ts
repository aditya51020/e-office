import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;
    const queryToken = request.query?.token;
    let token = '';

    console.log(`[AuthGuard] Processing request: ${request.method} ${request.url}`);
    console.log(`[AuthGuard] Headers:`, JSON.stringify(request.headers));
    console.log(`[AuthGuard] Query params:`, JSON.stringify(request.query));

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (queryToken) {
      token = queryToken as string;
    }

    if (!token) {
      console.log('[AuthGuard] Access denied: No token found in header or query.');
      throw new UnauthorizedException('Authentication required (Token missing in header or query)');
    }

    const decoded = await this.authService.verifyToken(token);
    console.log('[AuthGuard] Token decoded:', decoded ? 'YES' : 'NO');

    if (!decoded || !decoded.sub) {
      console.log('[AuthGuard] Access denied: Invalid or expired token.');
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException(`Your account is ${user.status}. Access denied.`);
    }

    // Attach user to request for decorators/guards
    request.user = user;
    return true;
  }
}
