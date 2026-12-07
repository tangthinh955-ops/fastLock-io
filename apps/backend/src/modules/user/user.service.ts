import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../core/prisma/prisma.service';
import { GetUsersQueryDto } from './dto/get-users-query.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const BCRYPT_SALT_ROUNDS = 10;

const userAdminSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
  _count: {
    select: {
      products: true,
      livestreams: true,
      orders: true,
    },
  },
} satisfies Prisma.UserSelect;

function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    (error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === code) ||
    (typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === code)
  );
}

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  // Hàm tìm User bằng email để so sánh lúc đăng nhập
  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  // Lấy danh sách người dùng có phân trang, tìm kiếm, lọc role và thống kê toàn hệ thống (ADMIN)
  async findAll(query: GetUsersQueryDto = {}) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const search = query.search?.trim() || undefined;
    const role = query.role;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};
    if (role) {
      where.role = role;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [data, total, groupedRoles] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: userAdminSelect,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { _all: true },
      }),
    ]);

    let adminCount = 0;
    let sellerCount = 0;
    let buyerCount = 0;

    for (const item of groupedRoles) {
      if (item.role === Role.ADMIN) {
        adminCount = item._count._all;
      } else if (item.role === Role.SELLER) {
        sellerCount = item._count._all;
      } else if (item.role === Role.BUYER) {
        buyerCount = item._count._all;
      }
    }

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      roleCounts: {
        total: adminCount + sellerCount + buyerCount,
        ADMIN: adminCount,
        SELLER: sellerCount,
        BUYER: buyerCount,
      },
    };
  }

  // Tạo tài khoản mới bởi ADMIN
  async createByAdmin(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const name = dto.name.trim();

    const existing = await this.prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Email này đã được sử dụng trong hệ thống');
    }

    const hashedPassword = await bcrypt.hash(
      dto.password.trim(),
      BCRYPT_SALT_ROUNDS,
    );

    try {
      return await this.prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: dto.role,
        },
        select: userAdminSelect,
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException('Email này đã được sử dụng trong hệ thống');
      }
      throw error;
    }
  }

  // Cập nhật thông tin / quyền / đặt lại mật khẩu tài khoản bởi ADMIN
  async updateByAdmin(id: string, dto: UpdateUserDto, currentAdminId: string) {
    if (
      id === currentAdminId &&
      dto.role !== undefined &&
      dto.role !== Role.ADMIN
    ) {
      throw new BadRequestException(
        'Bạn không thể tự hạ quyền tài khoản quản trị viên của chính mình',
      );
    }

    const nextName = dto.name !== undefined ? dto.name.trim() : undefined;
    const nextEmail =
      dto.email !== undefined ? dto.email.trim().toLowerCase() : undefined;
    const nextPassword =
      typeof dto.password === 'string' && dto.password.trim() !== ''
        ? dto.password.trim()
        : undefined;
    const hashedPassword = nextPassword
      ? await bcrypt.hash(nextPassword, BCRYPT_SALT_ROUNDS)
      : undefined;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({
          where: { id },
          select: { id: true, email: true, role: true },
        });

        if (!existing) {
          throw new NotFoundException('Không tìm thấy tài khoản');
        }

        if (
          existing.role === Role.ADMIN &&
          dto.role !== undefined &&
          dto.role !== Role.ADMIN
        ) {
          const adminCount = await tx.user.count({
            where: { role: Role.ADMIN },
          });
          if (adminCount <= 1) {
            throw new BadRequestException(
              'Không thể hạ quyền quản trị viên cuối cùng của hệ thống',
            );
          }
        }

        if (
          nextEmail !== undefined &&
          nextEmail !== existing.email.toLowerCase()
        ) {
          const conflict = await tx.user.findFirst({
            where: {
              id: { not: id },
              email: { equals: nextEmail, mode: 'insensitive' },
            },
            select: { id: true },
          });
          if (conflict) {
            throw new ConflictException(
              'Email này đã được sử dụng bởi tài khoản khác',
            );
          }
        }

        const data: Prisma.UserUpdateInput = {};
        if (nextName !== undefined) {
          data.name = nextName;
        }
        if (nextEmail !== undefined) {
          data.email = nextEmail;
        }
        if (dto.role !== undefined) {
          data.role = dto.role;
        }
        if (hashedPassword !== undefined) {
          data.password = hashedPassword;
        }

        return tx.user.update({
          where: { id },
          data,
          select: userAdminSelect,
        });
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException(
          'Email này đã được sử dụng bởi tài khoản khác',
        );
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException('Không tìm thấy tài khoản');
      }
      throw error;
    }
  }

  // Xóa tài khoản bởi ADMIN (chặn tự xóa, admin cuối cùng, và user còn dữ liệu nghiệp vụ)
  async removeByAdmin(id: string, currentAdminId: string) {
    if (id === currentAdminId) {
      throw new BadRequestException(
        'Bạn không thể tự xóa tài khoản của chính mình',
      );
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({
          where: { id },
          select: {
            id: true,
            role: true,
            _count: {
              select: {
                products: true,
                livestreams: true,
                orders: true,
              },
            },
          },
        });

        if (!existing) {
          throw new NotFoundException('Không tìm thấy tài khoản');
        }

        if (existing.role === Role.ADMIN) {
          const adminCount = await tx.user.count({
            where: { role: Role.ADMIN },
          });
          if (adminCount <= 1) {
            throw new BadRequestException(
              'Không thể xóa quản trị viên cuối cùng của hệ thống',
            );
          }
        }

        const { products, livestreams, orders } = existing._count;
        const parts: string[] = [];
        if (products > 0) {
          parts.push(`${products} sản phẩm`);
        }
        if (livestreams > 0) {
          parts.push(`${livestreams} phiên live`);
        }
        if (orders > 0) {
          parts.push(`${orders} đơn hàng`);
        }

        if (parts.length > 0) {
          throw new ConflictException(
            `Không thể xóa tài khoản vì vẫn còn dữ liệu nghiệp vụ liên quan (${parts.join(', ')}).`,
          );
        }

        await tx.directMessage.deleteMany({
          where: {
            OR: [{ senderId: id }, { receiverId: id }],
          },
        });

        await tx.conversation.deleteMany({
          where: {
            OR: [{ buyerId: id }, { sellerId: id }],
          },
        });

        await tx.kbEntry.deleteMany({
          where: { sellerId: id },
        });

        await tx.user.delete({
          where: { id },
        });

        return { deleted: true, id };
      });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2003')) {
        throw new ConflictException(
          'Không thể xóa tài khoản do vẫn còn dữ liệu liên quan trong hệ thống',
        );
      }
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException('Không tìm thấy tài khoản');
      }
      throw error;
    }
  }
}
