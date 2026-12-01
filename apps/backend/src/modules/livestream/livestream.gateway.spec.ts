import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../../core/prisma/prisma.service';
import { LivestreamCommentProcessor } from './livestream-comment.processor';
import { LivestreamGateway } from './livestream.gateway';

describe('LivestreamGateway', () => {
  const processComment = jest.fn();
  const verify = jest.fn();
  const findUniqueUser = jest.fn();
  const findUniqueLivestream = jest.fn();
  const findFirstProduct = jest.fn();

  let gateway: LivestreamGateway;

  beforeEach(() => {
    processComment.mockReset().mockResolvedValue(undefined);
    verify.mockReset().mockReturnValue({
      sub: 'user-1',
      email: 'buyer@liveorder.com',
      role: Role.BUYER,
    });
    findUniqueUser.mockReset().mockResolvedValue({
      id: 'user-1',
      name: 'Trần Thị B',
      role: Role.BUYER,
    });
    findUniqueLivestream.mockReset();
    findFirstProduct.mockReset();

    gateway = new LivestreamGateway(
      { processComment } as unknown as LivestreamCommentProcessor,
      { verify } as unknown as JwtService,
      {
        user: { findUnique: findUniqueUser },
        livestream: { findUnique: findUniqueLivestream },
        product: { findFirst: findFirstProduct },
      } as unknown as PrismaService,
    );
    gateway.server = {} as Server;
  });

  it('xác thực JWT và nạp thông tin user mới nhất từ Prisma khi kết nối Socket', async () => {
    const emit = jest.fn();
    const disconnect = jest.fn();
    const client = {
      id: 'sock-1',
      handshake: { auth: { token: 'valid-jwt' } },
      data: {},
      emit,
      disconnect,
    } as unknown as Socket;

    await gateway.handleConnection(client);

    expect(findUniqueUser).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { id: true, name: true, role: true },
    });
    expect(client.data.user).toEqual({
      userId: 'user-1',
      email: 'buyer@liveorder.com',
      role: Role.BUYER,
      name: 'Trần Thị B',
    });
    expect(disconnect).not.toHaveBeenCalled();
  });

  it('ngắt kết nối và phát auth_error khi user không tồn tại trong DB', async () => {
    findUniqueUser.mockResolvedValueOnce(null);
    const emit = jest.fn();
    const disconnect = jest.fn();
    const client = {
      id: 'sock-2',
      handshake: { auth: { token: 'valid-jwt' } },
      data: {},
      emit,
      disconnect,
    } as unknown as Socket;

    await gateway.handleConnection(client);

    expect(emit).toHaveBeenCalledWith('auth_error', {
      message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
    });
    expect(disconnect).toHaveBeenCalledWith(true);
  });

  it('trim, giới hạn 500 ký tự, không tin buyerName từ client và truyền buyerRole + client', async () => {
    const emit = jest.fn();
    const client = {
      id: 'sock-3',
      data: {
        user: {
          userId: 'user-1',
          email: 'buyer@liveorder.com',
          role: Role.BUYER,
          name: 'Trần Thị B',
        },
      },
      emit,
    } as unknown as Socket;

    const longComment = `   ${'A'.repeat(550)}   `;
    await gateway.handleSendComment(client, {
      livestreamId: 'stream-1',
      buyerName: 'Tên Giả Mạo',
      commentText: longComment,
    });

    expect(processComment).toHaveBeenCalledWith(
      gateway.server,
      {
        livestreamId: 'stream-1',
        buyerId: 'user-1',
        buyerName: 'Trần Thị B',
        buyerRole: Role.BUYER,
        commentText: 'A'.repeat(500),
        phone: undefined,
      },
      client,
    );
  });

  it('bỏ qua send_comment khi dữ liệu không hợp lệ hoặc rỗng sau trim', async () => {
    const client = {
      id: 'sock-4',
      data: {
        user: {
          userId: 'user-1',
          email: 'buyer@liveorder.com',
          role: Role.BUYER,
          name: 'Trần Thị B',
        },
      },
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handleSendComment(client, {
      livestreamId: 'stream-1',
      commentText: '    ',
    });
    await gateway.handleSendComment(client, undefined);

    expect(processComment).not.toHaveBeenCalled();
  });

  it('đếm mắt xem BUYER duy nhất và phát viewer_count khi vào/rời/ngắt kết nối phòng', async () => {
    const roomEmit = jest.fn();
    gateway.server = {
      to: jest.fn(() => ({ emit: roomEmit })),
    } as unknown as Server;

    const makeClient = (id: string, userId: string, role: Role) =>
      ({
        id,
        data: { user: { userId, role } },
        join: jest.fn().mockResolvedValue(undefined),
        leave: jest.fn().mockResolvedValue(undefined),
        emit: jest.fn(),
      }) as unknown as Socket;

    const seller = makeClient('sock-seller', 'seller-1', Role.SELLER);
    const buyer1TabA = makeClient('sock-b1-a', 'buyer-1', Role.BUYER);
    const buyer1TabB = makeClient('sock-b1-b', 'buyer-1', Role.BUYER);
    const buyer2 = makeClient('sock-b2', 'buyer-2', Role.BUYER);

    await gateway.handleJoinRoom(seller, { livestreamId: 'stream-1' });
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 0,
    });

    await gateway.handleJoinRoom(buyer1TabA, { livestreamId: 'stream-1' });
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 1,
    });

    await gateway.handleJoinRoom(buyer1TabB, { livestreamId: 'stream-1' });
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 1,
    });

    await gateway.handleJoinRoom(buyer2, { livestreamId: 'stream-1' });
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 2,
    });

    gateway.handleDisconnect(buyer2);
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 1,
    });

    await gateway.handleLeaveRoom(buyer1TabA, { livestreamId: 'stream-1' });
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 1,
    });

    gateway.handleDisconnect(buyer1TabB);
    expect(roomEmit).toHaveBeenLastCalledWith('viewer_count', {
      livestreamId: 'stream-1',
      viewerCount: 0,
    });
  });

  it('cho phép chủ Shop (SELLER) ghim sản phẩm và gửi pinnedProduct cho BUYER vào phòng sau', async () => {
    const roomEmit = jest.fn();
    gateway.server = {
      to: jest.fn(() => ({ emit: roomEmit })),
      emit: jest.fn(),
    } as unknown as Server;

    findUniqueLivestream.mockResolvedValue({
      id: 'stream-1',
      sellerId: 'seller-1',
      status: 'LIVE',
    });
    findFirstProduct.mockResolvedValue({
      id: 'prod-1',
      sku: 'SP01',
      name: 'Áo thun Spotlight',
      price: 199000,
      stock: 15,
      imageUrl: 'https://cdn.example.com/sp01.jpg',
    });

    const sellerClient = {
      id: 'sock-seller',
      data: { user: { userId: 'seller-1', role: Role.SELLER } },
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handlePinProduct(sellerClient, {
      livestreamId: 'stream-1',
      productId: 'prod-1',
    });

    const expectedPinned = {
      id: 'prod-1',
      sku: 'SP01',
      name: 'Áo thun Spotlight',
      price: 199000,
      stock: 15,
      imageUrl: 'https://cdn.example.com/sp01.jpg',
    };

    expect(findUniqueLivestream).toHaveBeenCalledWith({
      where: { id: 'stream-1' },
      select: { id: true, sellerId: true, status: true },
    });
    expect(findFirstProduct).toHaveBeenCalledWith({
      where: { id: 'prod-1', sellerId: 'seller-1' },
      select: {
        id: true,
        sku: true,
        name: true,
        price: true,
        stock: true,
        imageUrl: true,
      },
    });
    expect(roomEmit).toHaveBeenCalledWith('pinned_product_changed', {
      livestreamId: 'stream-1',
      product: expectedPinned,
    });
    expect(sellerClient.emit).not.toHaveBeenCalledWith(
      'pin_product_error',
      expect.anything(),
    );

    const lateBuyer = {
      id: 'sock-buyer-late',
      data: { user: { userId: 'buyer-99', role: Role.BUYER } },
      join: jest.fn().mockResolvedValue(undefined),
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handleJoinRoom(lateBuyer, { livestreamId: 'stream-1' });

    expect(lateBuyer.emit).toHaveBeenCalledWith('room_joined', {
      livestreamId: 'stream-1',
      status: 'SUCCESS',
      viewerCount: 1,
      pinnedProduct: expectedPinned,
    });
  });

  it('cho phép chủ Shop (SELLER) bỏ ghim sản phẩm với productId = null', async () => {
    const roomEmit = jest.fn();
    gateway.server = {
      to: jest.fn(() => ({ emit: roomEmit })),
      emit: jest.fn(),
    } as unknown as Server;

    findUniqueLivestream.mockResolvedValue({
      id: 'stream-1',
      sellerId: 'seller-1',
      status: 'LIVE',
    });
    findFirstProduct.mockResolvedValue({
      id: 'prod-1',
      sku: 'SP01',
      name: 'Áo thun Spotlight',
      price: 199000,
      stock: 15,
      imageUrl: null,
    });

    const sellerClient = {
      id: 'sock-seller',
      data: { user: { userId: 'seller-1', role: Role.SELLER } },
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handlePinProduct(sellerClient, {
      livestreamId: 'stream-1',
      productId: 'prod-1',
    });
    await gateway.handlePinProduct(sellerClient, {
      livestreamId: 'stream-1',
      productId: null,
    });

    expect(roomEmit).toHaveBeenLastCalledWith('pinned_product_changed', {
      livestreamId: 'stream-1',
      product: null,
    });

    const buyer = {
      id: 'sock-buyer',
      data: { user: { userId: 'buyer-1', role: Role.BUYER } },
      join: jest.fn().mockResolvedValue(undefined),
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handleJoinRoom(buyer, { livestreamId: 'stream-1' });
    expect(buyer.emit).toHaveBeenCalledWith('room_joined', {
      livestreamId: 'stream-1',
      status: 'SUCCESS',
      viewerCount: 1,
      pinnedProduct: null,
    });
  });

  it('từ chối BUYER hoặc SELLER không phải chủ phiên Live khi gọi pin_product', async () => {
    const roomEmit = jest.fn();
    gateway.server = {
      to: jest.fn(() => ({ emit: roomEmit })),
      emit: jest.fn(),
    } as unknown as Server;

    const buyerClient = {
      id: 'sock-buyer',
      data: { user: { userId: 'buyer-1', role: Role.BUYER } },
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handlePinProduct(buyerClient, {
      livestreamId: 'stream-1',
      productId: 'prod-1',
    });

    expect(buyerClient.emit).toHaveBeenCalledWith('pin_product_error', {
      message: 'Chỉ chủ Shop mới có quyền ghim sản phẩm trên phiên Live.',
    });
    expect(findUniqueLivestream).not.toHaveBeenCalled();

    findUniqueLivestream.mockResolvedValue({
      id: 'stream-1',
      sellerId: 'seller-owner',
      status: 'LIVE',
    });

    const otherSellerClient = {
      id: 'sock-other-seller',
      data: { user: { userId: 'seller-other', role: Role.SELLER } },
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handlePinProduct(otherSellerClient, {
      livestreamId: 'stream-1',
      productId: 'prod-1',
    });

    expect(otherSellerClient.emit).toHaveBeenCalledWith('pin_product_error', {
      message: 'Bạn không có quyền ghim sản phẩm cho phiên Live này.',
    });
    expect(roomEmit).not.toHaveBeenCalled();
  });

  it('xóa sản phẩm đang ghim khi notifyStreamEnded được gọi', async () => {
    const roomEmit = jest.fn();
    const serverEmit = jest.fn();
    gateway.server = {
      to: jest.fn(() => ({ emit: roomEmit })),
      emit: serverEmit,
    } as unknown as Server;

    findUniqueLivestream.mockResolvedValue({
      id: 'stream-1',
      sellerId: 'seller-1',
      status: 'LIVE',
    });
    findFirstProduct.mockResolvedValue({
      id: 'prod-1',
      sku: 'SP01',
      name: 'Áo thun Spotlight',
      price: 199000,
      stock: 15,
      imageUrl: null,
    });

    const sellerClient = {
      id: 'sock-seller',
      data: { user: { userId: 'seller-1', role: Role.SELLER } },
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handlePinProduct(sellerClient, {
      livestreamId: 'stream-1',
      productId: 'prod-1',
    });

    gateway.notifyStreamEnded('stream-1');
    expect(serverEmit).toHaveBeenCalledWith('stream_ended', {
      livestreamId: 'stream-1',
    });

    const laterBuyer = {
      id: 'sock-buyer-after-end',
      data: { user: { userId: 'buyer-2', role: Role.BUYER } },
      join: jest.fn().mockResolvedValue(undefined),
      emit: jest.fn(),
    } as unknown as Socket;

    await gateway.handleJoinRoom(laterBuyer, { livestreamId: 'stream-1' });
    expect(laterBuyer.emit).toHaveBeenCalledWith('room_joined', {
      livestreamId: 'stream-1',
      status: 'SUCCESS',
      viewerCount: 1,
      pinnedProduct: null,
    });
  });
});
