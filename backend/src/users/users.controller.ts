import { Controller, Post, Body, Get, Param, Req, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService
  ) {}

  @Post()
  createUser(@Body() data: { name: string; email: string }) {
    return this.usersService.createUser(data);
  }

  @Get('me')
  async getMe(@Req() req: any) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid token');
    }
    const token = authHeader.split(' ')[1];
    const decoded = this.jwtService.decode(token) as any;
    if (!decoded || !decoded.sub) return null;
    
    return this.usersService.findOne(decoded.sub);
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Get(':id/files')
  getFiles(@Param('id') id: string) {
    return this.usersService.getAssignedFiles(id);
  }
}
