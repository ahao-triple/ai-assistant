import { Controller, Get, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { OpenaiService } from './openai.service';

@Controller('openai')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OpenaiController {
  constructor(private readonly openaiService: OpenaiService) {}

  @Get('models')
  @Roles(Role.admin)
  listModels() {
    return this.openaiService.listModels();
  }
}
