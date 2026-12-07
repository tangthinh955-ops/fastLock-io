import 'reflect-metadata';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../core/prisma/prisma.service';
import { UserService } from './user.service';
import { GetUsersQueryDto } from './dto/get-users-query.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
}));

const mockedBcryptHash = bcrypt.hash as jest.MockedFunction<
  (data: string | Buffer, saltOrRounds: string | number) => Promise<string>
>;

describe('UserService', () => {
  let service: UserService;

  const mockTx = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    directMessage: {
      deleteMany: jest.fn(),
    },
    conversation: {
      deleteMany: jest.fn(),
    },
    kbEntry: {
      deleteMany: jest.fn(),
    },
  };

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const sampleUser = {
    id: 'user-1',
    email: 'seller@example.com',
    name: 'Seller Demo',
    role: Role.SELLER,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    _count: {
      products: 3,
      livestreams: 1,
      orders: 0,
    },
  };

  beforeEach(() => {
    jest.resetAllMocks();
    mockedBcryptHash.mockResolvedValue('$2b$10$hashedpassword');
    mockPrisma.$transaction.mockImplementation(
      async (callback: (tx: typeof mockTx) => Promise<unknown>) =>
        callback(mockTx),
    );
    service = new UserService(mockPrisma as unknown as PrismaService);
  });

  describe('findByEmail', () => {
    it('nên giữ nguyên truy vấn findUnique theo email cho AuthService', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'a@example.com',
        password: 'hash',
      });

      const result = await service.findByEmail('a@example.com');

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'a@example.com' },
      });
      expect(result).toEqual({
        id: 'user-1',
        email: 'a@example.com',
        password: 'hash',
      });
    });
  });

  describe('findAll', () => {
    it('nên dùng mặc định phân trang (page=1, limit=10), giữ _count và không select password', async () => {
      mockPrisma.user.findMany.mockResolvedValue([sampleUser]);
      mockPrisma.user.count.mockResolvedValue(1);
      mockPrisma.user.groupBy.mockResolvedValue([
        { role: Role.ADMIN, _count: { _all: 1 } },
        { role: Role.SELLER, _count: { _all: 2 } },
        { role: Role.BUYER, _count: { _all: 5 } },
      ]);

      const result = await service.findAll({});

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
        where: {},
        skip: 0,
        take: 10,
        select: {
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
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(
        mockPrisma.user.findMany.mock.calls[0][0].select.password,
      ).toBeUndefined();
      expect(mockPrisma.user.count).toHaveBeenCalledWith({ where: {} });
      expect(mockPrisma.user.groupBy).toHaveBeenCalledWith({
        by: ['role'],
        _count: { _all: true },
      });
      expect(result).toEqual({
        data: [sampleUser],
        meta: {
          total: 1,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
        roleCounts: {
          total: 8,
          ADMIN: 1,
          SELLER: 2,
          BUYER: 5,
        },
      });
    });

    it('nên lọc theo search và role nhưng vẫn trả roleCounts toàn hệ thống không lọc', async () => {
      mockPrisma.user.findMany.mockResolvedValue([sampleUser]);
      mockPrisma.user.count.mockResolvedValue(11);
      mockPrisma.user.groupBy.mockResolvedValue([
        { role: Role.ADMIN, _count: { _all: 2 } },
        { role: Role.SELLER, _count: { _all: 11 } },
        { role: Role.BUYER, _count: { _all: 20 } },
      ]);

      const result = await service.findAll({
        page: 2,
        limit: 5,
        search: '  seller  ',
        role: Role.SELLER,
      });

      const expectedWhere = {
        role: Role.SELLER,
        OR: [
          { name: { contains: 'seller', mode: 'insensitive' } },
          { email: { contains: 'seller', mode: 'insensitive' } },
        ],
      };

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expectedWhere,
          skip: 5,
          take: 5,
        }),
      );
      expect(mockPrisma.user.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });
      expect(mockPrisma.user.groupBy).toHaveBeenCalledWith({
        by: ['role'],
        _count: { _all: true },
      });
      expect(result.meta).toEqual({
        total: 11,
        page: 2,
        limit: 5,
        totalPages: 3,
      });
      expect(result.roleCounts).toEqual({
        total: 33,
        ADMIN: 2,
        SELLER: 11,
        BUYER: 20,
      });
    });

    it('nên xử lý trường hợp không có kết quả (0 bản ghi) và roleCounts thiếu nhóm', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.user.groupBy.mockResolvedValue([
        { role: Role.ADMIN, _count: { _all: 1 } },
      ]);

      const result = await service.findAll({
        search: 'khong-ton-tai',
        role: Role.BUYER,
      });

      expect(result).toEqual({
        data: [],
        meta: {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
        },
        roleCounts: {
          total: 1,
          ADMIN: 1,
          SELLER: 0,
          BUYER: 0,
        },
      });
    });
  });

  describe('createByAdmin', () => {
    it('nên chuẩn hóa email, hash mật khẩu và trả về user không có password', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'new-user',
        email: 'new.user@example.com',
        name: 'Người Dùng Mới',
        role: Role.SELLER,
        createdAt: new Date('2026-02-01T00:00:00.000Z'),
        _count: { products: 0, livestreams: 0, orders: 0 },
      });

      const result = await service.createByAdmin({
        name: '  Người Dùng Mới  ',
        email: '  New.User@Example.COM  ',
        password: 'password123',
        role: Role.SELLER,
      });

      expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
        where: {
          email: { equals: 'new.user@example.com', mode: 'insensitive' },
        },
        select: { id: true },
      });
      expect(mockedBcryptHash).toHaveBeenCalledWith('password123', 10);
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          name: 'Người Dùng Mới',
          email: 'new.user@example.com',
          password: '$2b$10$hashedpassword',
          role: Role.SELLER,
        },
        select: expect.objectContaining({
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
          _count: expect.any(Object),
        }),
      });
      expect('password' in result).toBe(false);
    });

    it('nên ném ConflictException khi email đã tồn tại ở bước kiểm tra trước', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.createByAdmin({
          name: 'Duplicate',
          email: 'ADMIN@example.com',
          password: 'password123',
          role: Role.BUYER,
        }),
      ).rejects.toThrow(
        new ConflictException('Email này đã được sử dụng trong hệ thống'),
      );

      expect(mockedBcryptHash).not.toHaveBeenCalled();
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('nên ném ConflictException khi Prisma trả lỗi P2002 (race condition)', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.user.create.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.createByAdmin({
          name: 'Race User',
          email: 'race@example.com',
          password: 'password123',
          role: Role.BUYER,
        }),
      ).rejects.toThrow(
        new ConflictException('Email này đã được sử dụng trong hệ thống'),
      );
    });
  });

  describe('updateByAdmin', () => {
    it('nên cập nhật thành công khi không đổi mật khẩu', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        email: 'old@example.com',
        role: Role.BUYER,
      });
      mockTx.user.findFirst.mockResolvedValue(null);
      mockTx.user.update.mockResolvedValue({
        ...sampleUser,
        id: 'user-2',
        name: 'Tên Mới',
        email: 'new@example.com',
        role: Role.SELLER,
      });

      const result = await service.updateByAdmin(
        'user-2',
        {
          name: '  Tên Mới  ',
          email: '  NEW@Example.com ',
          role: Role.SELLER,
        },
        'admin-1',
      );

      expect(mockedBcryptHash).not.toHaveBeenCalled();
      expect(mockTx.user.update).toHaveBeenCalledWith({
        where: { id: 'user-2' },
        data: {
          name: 'Tên Mới',
          email: 'new@example.com',
          role: Role.SELLER,
        },
        select: expect.objectContaining({
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        }),
      });
      expect(result.email).toBe('new@example.com');
    });

    it('nên hash mật khẩu mới khi đặt lại mật khẩu và bỏ qua nếu password rỗng', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        email: 'buyer@example.com',
        role: Role.BUYER,
      });
      mockTx.user.update.mockResolvedValue(sampleUser);

      await service.updateByAdmin(
        'user-2',
        { password: 'newSecretPassword' },
        'admin-1',
      );

      expect(mockedBcryptHash).toHaveBeenCalledWith('newSecretPassword', 10);
      expect(mockTx.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-2' },
          data: { password: '$2b$10$hashedpassword' },
        }),
      );

      jest.clearAllMocks();
      mockPrisma.$transaction.mockImplementation(
        async (callback: (tx: typeof mockTx) => Promise<unknown>) =>
          callback(mockTx),
      );
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        email: 'buyer@example.com',
        role: Role.BUYER,
      });
      mockTx.user.update.mockResolvedValue(sampleUser);

      await service.updateByAdmin(
        'user-2',
        { name: 'Chỉ đổi tên', password: '   ' },
        'admin-1',
      );

      expect(mockedBcryptHash).not.toHaveBeenCalled();
      expect(mockTx.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { name: 'Chỉ đổi tên' },
        }),
      );
    });

    it('nên chặn admin tự hạ quyền tài khoản của chính mình', async () => {
      await expect(
        service.updateByAdmin(
          'admin-1',
          { role: Role.SELLER },
          'admin-1',
        ),
      ).rejects.toThrow(
        new BadRequestException(
          'Bạn không thể tự hạ quyền tài khoản quản trị viên của chính mình',
        ),
      );

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
      expect(mockedBcryptHash).not.toHaveBeenCalled();
    });

    it('nên chặn hạ quyền quản trị viên cuối cùng của hệ thống', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'admin-2',
        email: 'admin2@example.com',
        role: Role.ADMIN,
      });
      mockTx.user.count.mockResolvedValue(1);

      await expect(
        service.updateByAdmin(
          'admin-2',
          { role: Role.BUYER },
          'admin-1',
        ),
      ).rejects.toThrow(
        new BadRequestException(
          'Không thể hạ quyền quản trị viên cuối cùng của hệ thống',
        ),
      );

      expect(mockTx.user.update).not.toHaveBeenCalled();
    });

    it('nên cho phép hạ quyền admin khác khi hệ thống còn từ 2 admin trở lên', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'admin-2',
        email: 'admin2@example.com',
        role: Role.ADMIN,
      });
      mockTx.user.count.mockResolvedValue(2);
      mockTx.user.update.mockResolvedValue({
        ...sampleUser,
        id: 'admin-2',
        email: 'admin2@example.com',
        role: Role.SELLER,
      });

      const result = await service.updateByAdmin(
        'admin-2',
        { role: Role.SELLER },
        'admin-1',
      );

      expect(mockTx.user.count).toHaveBeenCalledWith({
        where: { role: Role.ADMIN },
      });
      expect(result.role).toBe(Role.SELLER);
    });

    it('nên ném ConflictException khi email trùng với tài khoản khác', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        email: 'old@example.com',
        role: Role.BUYER,
      });
      mockTx.user.findFirst.mockResolvedValue({ id: 'user-3' });

      await expect(
        service.updateByAdmin(
          'user-2',
          { email: 'taken@example.com' },
          'admin-1',
        ),
      ).rejects.toThrow(
        new ConflictException('Email này đã được sử dụng bởi tài khoản khác'),
      );

      expect(mockTx.user.findFirst).toHaveBeenCalledWith({
        where: {
          id: { not: 'user-2' },
          email: { equals: 'taken@example.com', mode: 'insensitive' },
        },
        select: { id: true },
      });
      expect(mockTx.user.update).not.toHaveBeenCalled();
    });

    it('nên ném NotFoundException khi tài khoản không tồn tại', async () => {
      mockTx.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateByAdmin('missing-id', { name: 'ABC' }, 'admin-1'),
      ).rejects.toThrow(new NotFoundException('Không tìm thấy tài khoản'));
    });

    it('nên chuyển lỗi Prisma P2002 thành ConflictException và P2025 thành NotFoundException', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        email: 'old@example.com',
        role: Role.BUYER,
      });
      mockTx.user.findFirst.mockResolvedValue(null);
      mockTx.user.update.mockRejectedValueOnce({ code: 'P2002' });

      await expect(
        service.updateByAdmin(
          'user-2',
          { email: 'race@example.com' },
          'admin-1',
        ),
      ).rejects.toThrow(
        new ConflictException('Email này đã được sử dụng bởi tài khoản khác'),
      );

      mockTx.user.update.mockRejectedValueOnce({ code: 'P2025' });

      await expect(
        service.updateByAdmin('user-2', { name: 'Ghost' }, 'admin-1'),
      ).rejects.toThrow(new NotFoundException('Không tìm thấy tài khoản'));
    });
  });

  describe('removeByAdmin', () => {
    it('nên dọn dữ liệu phụ trợ (directMessage, conversation, kbEntry) theo thứ tự rồi xóa user trong transaction', async () => {
      const callOrder: string[] = [];
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        role: Role.SELLER,
        _count: { products: 0, livestreams: 0, orders: 0 },
      });
      mockTx.directMessage.deleteMany.mockImplementation(async () => {
        callOrder.push('directMessage.deleteMany');
        return { count: 4 };
      });
      mockTx.conversation.deleteMany.mockImplementation(async () => {
        callOrder.push('conversation.deleteMany');
        return { count: 2 };
      });
      mockTx.kbEntry.deleteMany.mockImplementation(async () => {
        callOrder.push('kbEntry.deleteMany');
        return { count: 1 };
      });
      mockTx.user.delete.mockImplementation(async () => {
        callOrder.push('user.delete');
        return { id: 'user-2' };
      });

      const result = await service.removeByAdmin('user-2', 'admin-1');

      expect(mockTx.directMessage.deleteMany).toHaveBeenCalledWith({
        where: { OR: [{ senderId: 'user-2' }, { receiverId: 'user-2' }] },
      });
      expect(mockTx.conversation.deleteMany).toHaveBeenCalledWith({
        where: { OR: [{ buyerId: 'user-2' }, { sellerId: 'user-2' }] },
      });
      expect(mockTx.kbEntry.deleteMany).toHaveBeenCalledWith({
        where: { sellerId: 'user-2' },
      });
      expect(mockTx.user.delete).toHaveBeenCalledWith({
        where: { id: 'user-2' },
      });
      expect(callOrder).toEqual([
        'directMessage.deleteMany',
        'conversation.deleteMany',
        'kbEntry.deleteMany',
        'user.delete',
      ]);
      expect(result).toEqual({ deleted: true, id: 'user-2' });
    });

    it('nên chặn admin tự xóa tài khoản của chính mình', async () => {
      await expect(
        service.removeByAdmin('admin-1', 'admin-1'),
      ).rejects.toThrow(
        new BadRequestException('Bạn không thể tự xóa tài khoản của chính mình'),
      );

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('nên chặn xóa quản trị viên cuối cùng của hệ thống', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'admin-2',
        role: Role.ADMIN,
        _count: { products: 0, livestreams: 0, orders: 0 },
      });
      mockTx.user.count.mockResolvedValue(1);

      await expect(
        service.removeByAdmin('admin-2', 'admin-1'),
      ).rejects.toThrow(
        new BadRequestException(
          'Không thể xóa quản trị viên cuối cùng của hệ thống',
        ),
      );

      expect(mockTx.user.delete).not.toHaveBeenCalled();
    });

    it('nên cho phép xóa admin khác khi hệ thống còn từ 2 admin trở lên', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'admin-2',
        role: Role.ADMIN,
        _count: { products: 0, livestreams: 0, orders: 0 },
      });
      mockTx.user.count.mockResolvedValue(2);
      mockTx.directMessage.deleteMany.mockResolvedValue({ count: 0 });
      mockTx.conversation.deleteMany.mockResolvedValue({ count: 0 });
      mockTx.kbEntry.deleteMany.mockResolvedValue({ count: 0 });
      mockTx.user.delete.mockResolvedValue({ id: 'admin-2' });

      const result = await service.removeByAdmin('admin-2', 'admin-1');

      expect(mockTx.user.count).toHaveBeenCalledWith({
        where: { role: Role.ADMIN },
      });
      expect(result).toEqual({ deleted: true, id: 'admin-2' });
    });

    it('nên ném ConflictException liệt kê đúng các mục dữ liệu nghiệp vụ khác 0', async () => {
      mockTx.user.findUnique.mockResolvedValueOnce({
        id: 'seller-1',
        role: Role.SELLER,
        _count: { products: 3, livestreams: 2, orders: 5 },
      });

      await expect(
        service.removeByAdmin('seller-1', 'admin-1'),
      ).rejects.toThrow(
        new ConflictException(
          'Không thể xóa tài khoản vì vẫn còn dữ liệu nghiệp vụ liên quan (3 sản phẩm, 2 phiên live, 5 đơn hàng).',
        ),
      );

      mockTx.user.findUnique.mockResolvedValueOnce({
        id: 'seller-2',
        role: Role.SELLER,
        _count: { products: 4, livestreams: 0, orders: 1 },
      });

      await expect(
        service.removeByAdmin('seller-2', 'admin-1'),
      ).rejects.toThrow(
        new ConflictException(
          'Không thể xóa tài khoản vì vẫn còn dữ liệu nghiệp vụ liên quan (4 sản phẩm, 1 đơn hàng).',
        ),
      );

      expect(mockTx.directMessage.deleteMany).not.toHaveBeenCalled();
      expect(mockTx.user.delete).not.toHaveBeenCalled();
    });

    it('nên ném NotFoundException khi tài khoản cần xóa không tồn tại', async () => {
      mockTx.user.findUnique.mockResolvedValue(null);

      await expect(
        service.removeByAdmin('missing-id', 'admin-1'),
      ).rejects.toThrow(new NotFoundException('Không tìm thấy tài khoản'));
    });

    it('nên chuyển lỗi Prisma P2003 thành ConflictException', async () => {
      mockTx.user.findUnique.mockResolvedValue({
        id: 'user-2',
        role: Role.BUYER,
        _count: { products: 0, livestreams: 0, orders: 0 },
      });
      mockTx.directMessage.deleteMany.mockResolvedValue({ count: 0 });
      mockTx.conversation.deleteMany.mockResolvedValue({ count: 0 });
      mockTx.kbEntry.deleteMany.mockResolvedValue({ count: 0 });
      mockTx.user.delete.mockRejectedValue({ code: 'P2003' });

      await expect(
        service.removeByAdmin('user-2', 'admin-1'),
      ).rejects.toThrow(
        new ConflictException(
          'Không thể xóa tài khoản do vẫn còn dữ liệu liên quan trong hệ thống',
        ),
      );
    });
  });

  describe('DTO validation & transformation', () => {
    it('GetUsersQueryDto: ép kiểu page/limit, bỏ qua search/role rỗng và chuẩn hóa role thường sang hoa', async () => {
      const dto = plainToInstance(GetUsersQueryDto, {
        page: '2',
        limit: '25',
        search: '   ',
        role: ' seller ',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(25);
      expect(dto.search).toBeUndefined();
      expect(dto.role).toBe(Role.SELLER);

      const emptyRoleDto = plainToInstance(GetUsersQueryDto, { role: '' });
      expect(await validate(emptyRoleDto)).toHaveLength(0);
      expect(emptyRoleDto.role).toBeUndefined();

      const invalidDto = plainToInstance(GetUsersQueryDto, {
        page: '0',
        limit: '101',
        role: 'SUPERADMIN',
      });
      const invalidErrors = await validate(invalidDto);
      expect(invalidErrors.map((e) => e.property).sort()).toEqual([
        'limit',
        'page',
        'role',
      ]);
    });

    it('CreateUserDto: trim name, chuẩn hóa email và từ chối password dưới 6 ký tự', async () => {
      const valid = plainToInstance(CreateUserDto, {
        name: '  Admin Test  ',
        email: '  Admin@Test.COM ',
        password: '  secret1  ',
        role: Role.ADMIN,
      });
      expect(await validate(valid)).toHaveLength(0);
      expect(valid.name).toBe('Admin Test');
      expect(valid.email).toBe('admin@test.com');
      expect(valid.password).toBe('secret1');

      const invalid = plainToInstance(CreateUserDto, {
        name: '   ',
        email: 'not-an-email',
        password: '12345',
        role: 'UNKNOWN',
      });
      const errors = await validate(invalid);
      expect(errors.map((e) => e.property).sort()).toEqual([
        'email',
        'name',
        'password',
        'role',
      ]);
    });

    it('UpdateUserDto: password rỗng/khoảng trắng bị bỏ qua, password không rỗng < 6 ký tự bị lỗi 400', async () => {
      const omitBlankPassword = plainToInstance(UpdateUserDto, {
        name: '  Updated Name  ',
        password: '   ',
      });
      expect(await validate(omitBlankPassword)).toHaveLength(0);
      expect(omitBlankPassword.name).toBe('Updated Name');
      expect(omitBlankPassword.password).toBeUndefined();

      const shortPassword = plainToInstance(UpdateUserDto, {
        password: '12345',
      });
      const shortErrors = await validate(shortPassword);
      expect(shortErrors.map((e) => e.property)).toEqual(['password']);

      const blankName = plainToInstance(UpdateUserDto, {
        name: '   ',
      });
      const blankNameErrors = await validate(blankName);
      expect(blankNameErrors.map((e) => e.property)).toEqual(['name']);
    });
  });
});
