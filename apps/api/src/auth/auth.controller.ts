/**
 * 文件说明：认证控制器，对外暴露登录与获取当前用户信息接口，保持接口层轻量。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { JwtPayload } from './types/jwt-payload.type';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    // Controller 只做参数接收与转发，真实认证逻辑全部下沉到 Service。
    return this.authService.login(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: JwtPayload) {
    // 当前用户信息直接从 JWT 载荷读取用户主键，再到服务层查询最新状态。
    return this.authService.me(user.sub);
  }
}
