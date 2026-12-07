import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { GetUsersQueryDto } from './dto/get-users-query.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  async getAllUsers(@Query() query: GetUsersQueryDto) {
    return this.userService.findAll(query);
  }

  @Post()
  async createUser(@Body() dto: CreateUserDto) {
    return this.userService.createByAdmin(dto);
  }

  @Patch(':id')
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser('userId') currentAdminId: string,
  ) {
    return this.userService.updateByAdmin(id, dto, currentAdminId);
  }

  @Delete(':id')
  async deleteUser(
    @Param('id') id: string,
    @CurrentUser('userId') currentAdminId: string,
  ) {
    return this.userService.removeByAdmin(id, currentAdminId);
  }
}
