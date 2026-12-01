import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

export const SEED_ADMIN_ID = 'a0000000-0000-4000-8000-000000000001';
export const SEED_SELLER_ID = 'a0000000-0000-4000-8000-000000000002';
export const SEED_BUYER_ID = 'a0000000-0000-4000-8000-000000000003';

export const SEED_SHOP_IDS = {
  menswear: SEED_SELLER_ID,
  womenswear: 'a0000000-0000-4000-8000-000000000012',
  streetwear: 'a0000000-0000-4000-8000-000000000013',
  homestyle: 'a0000000-0000-4000-8000-000000000014',
  beauty: 'a0000000-0000-4000-8000-000000000015',
} as const;

interface SeedProduct {
  sku: string;
  name: string;
  price: number;
  stock: number;
  imageUrl: string;
}

interface SeedKbEntry {
  keyword: string;
  answer: string;
}

interface SeedShop {
  id: string;
  email: string;
  name: string;
  products: SeedProduct[];
  kbEntries: SeedKbEntry[];
}

const SEED_SHOPS: SeedShop[] = [
  {
    id: SEED_SHOP_IDS.menswear,
    email: 'seller@liveorder.com',
    name: 'LiveOrder Menswear — Thời Trang Nam',
    products: [
      {
        sku: 'SP01',
        name: 'Áo Polo Nam Pique Phối Cổ Xanh Navy',
        price: 229000,
        stock: 25,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763191/wtexq2tnyfolkpuqw6tp.jpg',
      },
      {
        sku: 'SP02',
        name: 'Quần Jean Nam Slim-Fit Xanh Wash',
        price: 489000,
        stock: 18,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763925/asao3excm29dpgtke1fu.jpg',
      },
      {
        sku: 'SP03',
        name: 'Áo Thun Cotton Basic Trắng Ngà',
        price: 159000,
        stock: 30,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763925/uuitq4c7gjfiak9yefxx.jpg',
      },
      {
        sku: 'SP04',
        name: 'Áo Sơ Mi Nam Oxford Dài Tay Xanh Nhạt',
        price: 319000,
        stock: 16,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763925/bmiwwf0fwejsjjlpcdk6.jpg',
      },
      {
        sku: 'QS01',
        name: 'Quần Short Nhung Tăm Nam Màu Be',
        price: 189000,
        stock: 22,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763925/ov5aewlt5wxxgzli2kxz.jpg',
      },
      {
        sku: 'SP05',
        name: 'Áo Khoác Bomber Gió Nam Đen Nhám',
        price: 549000,
        stock: 12,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763925/oqlwyiscrznvhwz7g47w.jpg',
      },
      {
        sku: 'SP06',
        name: 'Quần Tây Nam Ống Đứng Xám Khói',
        price: 389000,
        stock: 14,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763927/q2wk4r2wdxndq7sqcumx.jpg',
      },
    ],
    kbEntries: [
      {
        keyword: 'Bảng size áo & quần nam',
        answer:
          'Bảng size áo nam (SP01, SP03, SP04, SP05): M (50-60kg, 1m60-1m68), L (61-70kg, 1m68-1m75), XL (71-80kg, 1m74-1m82), 2XL (81-90kg, 1m78-1m86). Quần (SP02, QS01, SP06): Size 29 (52-58kg), 30 (59-64kg), 31 (65-70kg), 32 (71-77kg), 34 (78-85kg). Thích mặc thoải mái anh chọn nhỉnh 1 size ạ.',
      },
      {
        keyword: 'Chính sách phí ship & thời gian giao hàng',
        answer:
          'Phí ship đồng giá 25.000đ toàn quốc, miễn phí ship (freeship) cho đơn từ 350.000đ. Nội thành TP.HCM & Hà Nội nhận sau 1-2 ngày (có giao hỏa tốc 2 giờ), các tỉnh thành khác 2-4 ngày. Hỗ trợ đồng kiểm trước khi nhận.',
      },
      {
        keyword: 'Chính sách đổi size & đổi trả hàng',
        answer:
          'Shop hỗ trợ đổi size hoặc đổi mẫu trong 7 ngày kể từ khi nhận hàng nếu sản phẩm còn nguyên tem mác, chưa giặt tẩy và chưa qua sử dụng. Nếu sản phẩm lỗi đường may hoặc giao nhầm mã, Shop chịu 100% phí ship 2 chiều.',
      },
      {
        keyword: 'Hướng dẫn chốt đơn Live & thanh toán VietQR',
        answer:
          'Khi xem Live, anh bình luận đúng cú pháp Mã SKU + SĐT (VD: SP01 0912345678), xác nhận địa chỉ nhận hàng để hệ thống giữ kho 2 phút và gửi mã VietQR payOS vào Hộp thư riêng. Quá 2 phút chưa thanh toán, đơn tự động hủy và hoàn tồn kho.',
      },
      {
        keyword: 'Chất liệu vải & hướng dẫn bảo quản',
        answer:
          'Áo polo SP01 dùng vải cá sấu Pique cotton co giãn 4 chiều thoáng mát; áo thun SP03 cotton 100% 240gsm không xù lông; sơ mi SP04 vải Oxford đứng form ít nhăn; jean SP02 denim co giãn nhẹ; bomber SP05 vải gió trượt nước 2 lớp. Nên lộn trái khi giặt máy và phơi nơi râm mát.',
      },
      {
        keyword: 'Địa chỉ showroom, giờ phát Live & CSKH',
        answer:
          'Showroom & kho hàng: 12 Nguyễn Văn Bảo, P.4, Gò Vấp, TP.HCM (mở cửa 8h30-21h30 mỗi ngày). Khung giờ phát Livestream săn ưu đãi: 12h00 và 20h00 hằng ngày. Cần xử lý đơn gấp anh nhắn "Gặp chủ shop" để nhân viên trực tiếp hỗ trợ.',
      },
    ],
  },
  {
    id: SEED_SHOP_IDS.womenswear,
    email: 'seller2@liveorder.com',
    name: 'Nàng Boutique — Thời Trang Nữ',
    products: [
      {
        sku: 'NB01',
        name: 'Đầm Midi Hoa Nhí Cổ Vuông Kem Pastel',
        price: 389000,
        stock: 18,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763866/ftncy3askvrzaxbqzd5g.jpg',
      },
      {
        sku: 'NB02',
        name: 'Áo Kiểu Lụa Satin Cổ Nơ Hồng Phấn',
        price: 269000,
        stock: 24,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763866/r9s10vwgp6kve0esv79j.jpg',
      },
      {
        sku: 'NB03',
        name: 'Áo Khoác Blazer Nữ 2 Lớp Be Sữa',
        price: 529000,
        stock: 14,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763923/ezo6mnqgm3kxmav7urct.jpg',
      },
      {
        sku: 'NB04',
        name: 'Quần Ống Rộng Cạp Cao Xếp Ly Trắng Kem',
        price: 319000,
        stock: 20,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763923/vdwhxcdzskv47ky7gh0r.jpg',
      },
      {
        sku: 'NB05',
        name: 'Chân Váy Xếp Ly Tennis Xám Tiêu',
        price: 239000,
        stock: 22,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763923/bp6tozq1uiofvpozbdun.jpg',
      },
      {
        sku: 'NB06',
        name: 'Set Áo Khoác & Chân Váy Dạ Tweed Nude',
        price: 649000,
        stock: 10,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763925/jlnqe2mtvqueqeoaupcp.jpg',
      },
    ],
    kbEntries: [
      {
        keyword: 'Bảng size váy, áo & quần nữ',
        answer:
          'Size S (40-47kg, eo 62-66cm, ngực 80-84cm), Size M (48-54kg, eo 67-71cm, ngực 85-89cm), Size L (55-62kg, eo 72-77cm, ngực 90-95cm), Size XL (63-70kg, eo 78-84cm). Chân váy NB05 có sẵn quần bảo hộ bên trong; quần NB04 dài 100cm hack dáng cực tôn chân.',
      },
      {
        keyword: 'Chính sách phí ship & giao hàng toàn quốc',
        answer:
          'Đồng giá ship 25.000đ toàn quốc, Freeship cho đơn từ 399.000đ hoặc mua từ 2 sản phẩm. Giao nội thành TP.HCM/Hà Nội trong 1-2 ngày, liên tỉnh 2-4 ngày. Khách được mở gói kiểm tra form và chất vải trước khi nhận.',
      },
      {
        keyword: 'Chính sách đổi trả & hỗ trợ sửa dáng',
        answer:
          'Nàng Boutique hỗ trợ đổi size/đổi mẫu trong 7 ngày với sản phẩm còn nguyên tag, chưa giặt và không dính nước hoa/mỹ phẩm. Miễn phí hoàn hàng 100% nếu giao sai mẫu hoặc có lỗi vải (vui lòng quay clip mở hộp).',
      },
      {
        keyword: 'Chốt đơn Livestream & thanh toán VietQR',
        answer:
          'Chị bình luận đúng mã SKU + SĐT trên Live (VD: NB01 0909123456), xác nhận địa chỉ giao hàng để giữ mẫu trong 2 phút và quét VietQR payOS gửi tự động trong Inbox. Đơn quá 2 phút chưa thanh toán sẽ tự động mở lại kho cho khách khác.',
      },
      {
        keyword: 'Chất liệu lụa, tweed & cách giặt ủi',
        answer:
          'Đầm NB01 voan tơ 2 lớp lót habutai mịn không lộ; áo NB02 lụa satin mềm bóng nhẹ; blazer NB03 vải tuyết mưa đứng phom có lớp lót lụa; set NB06 dạ tweed dệt sợi kim tuyến nhẹ. Khuyến khích giặt tay hoặc dùng túi giặt chế độ nhẹ, ủi hơi nước nhiệt thấp.',
      },
      {
        keyword: 'Thông tin cửa hàng & khung giờ Livestream',
        answer:
          'Cửa hàng Nàng Boutique: 245 Lê Văn Sỹ, P.13, Q.3, TP.HCM (mở cửa 9h00-21h30). Lịch Live ra mắt bộ sưu tập mới lúc 19h30 Thứ 3, Thứ 5, Thứ 7 & Chủ Nhật. Nhắn "Gặp chủ shop" bất cứ lúc nào để được stylist tư vấn riêng.',
      },
    ],
  },
  {
    id: SEED_SHOP_IDS.streetwear,
    email: 'seller3@liveorder.com',
    name: 'Urban Streetwear Studio',
    products: [
      {
        sku: 'SW01',
        name: 'Áo Hoodie Boxy Nỉ Bông Xám Wash',
        price: 459000,
        stock: 16,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763866/p6udh0wcrqimfk5e9hgq.jpg',
      },
      {
        sku: 'SW02',
        name: 'Áo Thun Oversize Graphic In Nổi Đen',
        price: 249000,
        stock: 28,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763865/vg0ufnw9i9zqxes3bvei.jpg',
      },
      {
        sku: 'SW03',
        name: 'Quần Cargo Túi Hộp Ống Rộng Xanh Rêu',
        price: 429000,
        stock: 15,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763865/fg8gnp7wlmahrxexhafo.jpg',
      },
      {
        sku: 'SW04',
        name: 'Mũ Lưỡi Trai Kaki Thêu Nổi Unisex',
        price: 149000,
        stock: 35,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763926/iewunmvp5rs87odfw9xe.jpg',
      },
      {
        sku: 'SW05',
        name: 'Túi Đeo Chéo Messenger Vải Canvas Chống Nước',
        price: 329000,
        stock: 20,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763927/efkvgkrdspffdvlfxxct.jpg',
      },
      {
        sku: 'SW06',
        name: 'Giày Sneaker Chunky Đế Độn Trắng Kem',
        price: 789000,
        stock: 12,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763927/grdx8cnbjvjzkcobaapk.jpg',
      },
    ],
    kbEntries: [
      {
        keyword: 'Bảng size form Oversize/Boxy & size giày',
        answer:
          'Áo/Quần Unisex (SW01, SW02, SW03) chuẩn form rộng: M (48-63kg, 1m55-1m68), L (64-76kg, 1m68-1m78), XL (77-92kg, 1m75-1m88). Mũ SW04 freesize có khóa chỉnh sau. Giày SW06 đủ size EU 36-44 (chân bè hoặc đi tất dày nên tăng 1 size, đế độn 4.5cm êm chân).',
      },
      {
        keyword: 'Chính sách phí ship & đóng gói hộp cứng',
        answer:
          'Ship đồng giá 28.000đ toàn quốc, miễn phí ship đơn từ 450.000đ. Giày SW06 và mũ SW04 luôn được bọc double-box chống móp form. Giao nhanh 1-2 ngày tại TP.HCM/Hà Nội và 2-4 ngày tại các tỉnh thành khác.',
      },
      {
        keyword: 'Chính sách đổi size & bảo hành keo giày',
        answer:
          'Đổi size miễn phí công trong 10 ngày (còn nguyên tem, hộp, đế giày chưa đi ngoài trời). Riêng sneaker SW06 bảo hành bung keo & chỉ may trong 6 tháng; túi SW05 bảo hành khóa kéo và khóa cài trong 3 tháng.',
      },
      {
        keyword: 'Chốt đơn nhanh trên Live & VietQR tự động',
        answer:
          'Cú pháp chốt đơn: Mã SKU + SĐT (VD: SW01 0987654321). Sau khi xác nhận địa chỉ trên màn hình Live, kho tự động giữ hàng 2 phút và gửi link + QR payOS vào Inbox. Thanh toán xong hệ thống xác nhận PAID ngay lập tức.',
      },
      {
        keyword: 'Chất liệu nỉ 420gsm, kaki cargo & canvas chống nước',
        answer:
          'Hoodie SW01 nỉ chân cua cotton 420gsm dày dặn, hiệu ứng acid wash độc bản; thun SW02 cotton 2 chiều 260gsm hình in nổi puff-print không bong tróc; quần SW03 kaki ripstop đứng ống; túi SW05 vải canvas phủ trượt nước đựng vừa iPad 11 inch.',
      },
      {
        keyword: 'Showroom Streetwear & lịch drop hàng mới',
        answer:
          'Studio trưng bày: 88 Sư Vạn Hạnh, P.12, Q.10, TP.HCM (10h00-22h00). Livestream xả kho & drop mẫu giới hạn lúc 20h30 Thứ 4, Thứ 6 và Chủ Nhật hằng tuần.',
      },
    ],
  },
  {
    id: SEED_SHOP_IDS.homestyle,
    email: 'seller4@liveorder.com',
    name: 'HomeStyle — Gia Dụng Thông Minh',
    products: [
      {
        sku: 'HS01',
        name: 'Bình Giữ Nhiệt Inox 316 750ml Xanh Mint',
        price: 219000,
        stock: 32,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763863/bncjwngebr7qoysqdjk3.jpg',
      },
      {
        sku: 'HS02',
        name: 'Đèn Bàn LED Cảm Ứng Chống Cận 3 Chế Độ',
        price: 349000,
        stock: 18,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763865/mumnkxvyftl1vekcvsha.jpg',
      },
      {
        sku: 'HS03',
        name: 'Máy Xay Sinh Tố Cầm Tay Sạc USB 6 Lưỡi',
        price: 289000,
        stock: 25,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763921/q0zhczlkwtavspgfrcbk.jpg',
      },
      {
        sku: 'HS04',
        name: 'Bộ 3 Hộp Thủy Tinh Chịu Nhiệt Nắp Khóa',
        price: 259000,
        stock: 20,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763923/jcbvmokcb7gvusqkjxmz.jpg',
      },
      {
        sku: 'HS05',
        name: 'Quạt Tích Điện Mini Để Bàn Siêu Êm',
        price: 199000,
        stock: 26,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763923/rn7gyot45rz9vxdryjx2.jpg',
      },
      {
        sku: 'HS06',
        name: 'Balo Laptop Chống Sốc 15.6 Inch Chống Thấm',
        price: 449000,
        stock: 15,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763923/stx9djr0upmcz6cfqn13.jpg',
      },
    ],
    kbEntries: [
      {
        keyword: 'Thông số kỹ thuật & kích thước sản phẩm',
        answer:
          'HS01: 750ml lõi inox 316 giữ nóng 12h/lạnh 24h. HS02: LED 10W chống chói CRI>90, 3 nhiệt độ màu, pin sạc Type-C dùng 6-8h. HS03: cối 380ml, 6 lưỡi inox 304, pin 4000mAh xay 12-15 cốc/lần sạc. HS04: 3 hộp 400ml/640ml/1040ml chịu nhiệt -20°C đến 400°C. HS05: 4 mức gió, pin 3600mAh chạy 4-10h, độ ồn <32dB. HS06: vừa laptop 15.6 inch, 42×30×14cm.',
      },
      {
        keyword: 'Chính sách phí ship & chống sốc hàng dễ vỡ',
        answer:
          'Phí ship đồng giá 25.000đ, miễn phí ship cho đơn từ 350.000đ. Hàng thủy tinh và thiết bị điện được quấn xốp nổ 3 lớp + dán tem hàng dễ vỡ. Nếu vỡ bể trong quá trình vận chuyển, Shop gửi bù mới 100% miễn phí.',
      },
      {
        keyword: 'Chính sách bảo hành 12 tháng & 1 đổi 1',
        answer:
          'Lỗi 1 đổi 1 trong 15 ngày đầu nếu lỗi nhà sản xuất (có video mở hộp). Thiết bị điện tử (đèn HS02, máy xay HS03, quạt HS05) bảo hành chính hãng 12 tháng theo SĐT đặt hàng; phụ kiện (HS01, HS06) bảo hành lỗi khóa/ron 6 tháng.',
      },
      {
        keyword: 'Hướng dẫn chốt đơn Live & thanh toán VietQR',
        answer:
          'Khách bình luận Mã SKU + SĐT trên Livestream (VD: HS02 0912345678), xác nhận địa chỉ nhận hàng để giữ hàng 2 phút và thanh toán qua mã VietQR payOS trong Inbox. Đơn xác nhận thành công sẽ đóng gói xuất kho ngay trong ngày.',
      },
      {
        keyword: 'Hướng dẫn sử dụng an toàn & bảo quản',
        answer:
          'Hộp thủy tinh HS04 dùng được trong lò vi sóng và lò nướng (nhớ tháo nắp nhựa trước khi quay). Máy xay HS03 bấm đúp 2 lần để khởi động an toàn, không nhúng ngập phần đế sạc vào nước. Đèn HS02 và quạt HS05 dùng củ sạc 5V-2A để bền pin.',
      },
      {
        keyword: 'Kho hàng, xuất hóa đơn & giờ Livestream',
        answer:
          'Kho HomeStyle: 56 Điện Biên Phủ, P.Đa Kao, Q.1, TP.HCM (8h00-21h00). Hỗ trợ xuất hóa đơn VAT điện tử cho khách công ty/văn phòng. Livestream test sản phẩm thực tế mỗi ngày lúc 11h30 và 20h00.',
      },
    ],
  },
  {
    id: SEED_SHOP_IDS.beauty,
    email: 'seller5@liveorder.com',
    name: 'GlowUp — Skincare & Beauty',
    products: [
      {
        sku: 'GU01',
        name: 'Kem Chống Nắng Nâng Tông Kiềm Dầu SPF50+',
        price: 279000,
        stock: 30,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763864/dvpjwhgos7vgvnxrahxc.jpg',
      },
      {
        sku: 'GU02',
        name: 'Serum Phục Hồi Cấp Ẩm Vitamin B5 30ml',
        price: 359000,
        stock: 22,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763921/xvponazw2aeddm1ydwoj.jpg',
      },
      {
        sku: 'GU03',
        name: 'Son Kem Lì Nhung Mịn Màu Đỏ Đất',
        price: 189000,
        stock: 40,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763921/dgd6j1ovqcnno6whillk.jpg',
      },
      {
        sku: 'GU04',
        name: 'Nước Tẩy Trang Micellar Dịu Nhẹ 400ml',
        price: 219000,
        stock: 28,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763921/snmwxruqx6mgc87erdnz.jpg',
      },
      {
        sku: 'GU05',
        name: 'Máy Rửa Mặt Silicon Sóng Âm Mini Hồng Pastel',
        price: 399000,
        stock: 14,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763922/mnwgqghc6cu6zduf5tmq.jpg',
      },
      {
        sku: 'GU06',
        name: 'Túi Đựng Mỹ Phẩm Du Lịch Da PU Chống Nước',
        price: 169000,
        stock: 24,
        imageUrl:
          'https://res.cloudinary.com/jemk3aqm/image/upload/v1795763922/vs0nfpz0b3aa1c0q86gg.jpg',
      },
    ],
    kbEntries: [
      {
        keyword: 'Tư vấn loại da, dung tích & hướng dẫn sử dụng',
        answer:
          'GU01 (50ml, SPF50+ PA++++): hợp da dầu/hỗn hợp thiên dầu, nâng tông nhẹ tự nhiên không vón. GU02 (30ml, 5% Panthenol B5 + HA): phục hồi da nhạy cảm, da treatment hoặc thiếu ẩm, dùng sáng & tối. GU03: đỏ đất tôn mọi tông da, chất nhung mịn không khô môi. GU04 (400ml): không cồn, không hương liệu, dùng được cho mắt môi. GU05: kháng nước IPX7, 5 cường độ rung.',
      },
      {
        keyword: 'Chính sách phí ship & quà tặng theo đơn',
        answer:
          'Phí ship đồng giá 22.000đ toàn quốc, miễn phí ship cho đơn từ 300.000đ. Đơn từ 500.000đ tặng kèm bông tẩy trang hoặc mini sample dưỡng ẩm. Giao nội thành 1-2 ngày, liên tỉnh 2-4 ngày, bọc chống sốc cẩn thận.',
      },
      {
        keyword: 'Cam kết chính hãng, hạn sử dụng & đổi trả',
        answer:
          '100% sản phẩm chính hãng có tem phụ tiếng Việt & hạn sử dụng xa (từ 24-36 tháng). Hỗ trợ đổi trả trong 7 ngày nếu giao nhầm, đổ vỡ hoặc lỗi niêm phong (cần video mở hộp). Máy rửa mặt GU05 bảo hành chính hãng 12 tháng, 1 đổi 1 trong 30 ngày nếu lỗi kỹ thuật.',
      },
      {
        keyword: 'Hướng dẫn chốt đơn Live & thanh toán VietQR',
        answer:
          'Bình luận đúng Mã SKU + SĐT trên phiên Live (VD: GU02 0933456789) và xác nhận địa chỉ để hệ thống giữ hàng 2 phút. Mã VietQR payOS tự động gửi ngay vào Hộp thư của bạn; quá 2 phút chưa chuyển khoản đơn sẽ tự hủy và hoàn kho.',
      },
      {
        keyword: 'Lưu ý bảo quản mỹ phẩm & vệ sinh máy rửa mặt',
        answer:
          'Bảo quản mỹ phẩm nơi thoáng mát dưới 30°C, tránh ánh nắng trực tiếp và đậy kín nắp sau khi dùng. Máy rửa mặt GU05 rửa sạch bằng nước sau mỗi lần dùng và sạc đầy 1 lần dùng được 30-45 ngày.',
      },
      {
        keyword: 'Cửa hàng GlowUp & lịch Live tư vấn skincare',
        answer:
          'Showroom GlowUp: 112 Phan Xích Long, P.2, Phú Nhuận, TP.HCM (9h00-21h30). Livestream soi da & hướng dẫn skincare hằng ngày lúc 19h00 và 21h00. Cần tư vấn routine theo tình trạng da cụ thể, bạn nhắn "Gặp chủ shop" để chuyên viên hỗ trợ.',
      },
    ],
  },
];

async function cleanupOrphanModeTestUsers(): Promise<number> {
  const candidates = await prisma.user.findMany({
    where: {
      email: {
        startsWith: 'mode-test-',
        endsWith: '@example.invalid',
      },
    },
    select: {
      id: true,
      _count: {
        select: {
          products: true,
          livestreams: true,
          orders: true,
          messagesSent: true,
          messagesRecv: true,
        },
      },
    },
  });

  let deletedCount = 0;
  for (const candidate of candidates) {
    const c = candidate._count;
    const isEmpty =
      c.products === 0 &&
      c.livestreams === 0 &&
      c.orders === 0 &&
      c.messagesSent === 0 &&
      c.messagesRecv === 0;
    if (!isEmpty) continue;

    await prisma.kbEntry.deleteMany({ where: { sellerId: candidate.id } });
    await prisma.conversation.deleteMany({
      where: {
        OR: [{ sellerId: candidate.id }, { buyerId: candidate.id }],
      },
    });
    await prisma.user.delete({ where: { id: candidate.id } });
    deletedCount += 1;
  }
  return deletedCount;
}

async function main() {
  console.log('Bắt đầu khởi tạo dữ liệu mẫu đa shop (Seeding 5 Shops + 3D Images)...');
  const passwordHash = await bcrypt.hash('123456', 10);

  // 1. Tạo ADMIN với UUID v4 cố định
  const admin = await prisma.user.upsert({
    where: { email: 'admin@liveorder.com' },
    update: { password: passwordHash, name: 'System Admin', role: Role.ADMIN },
    create: {
      id: SEED_ADMIN_ID,
      email: 'admin@liveorder.com',
      password: passwordHash,
      name: 'System Admin',
      role: Role.ADMIN,
    },
  });

  // 2. Tạo BUYER chính với UUID v4 cố định
  const buyer = await prisma.user.upsert({
    where: { email: 'buyer@liveorder.com' },
    update: { password: passwordHash, name: 'Khách hàng', role: Role.BUYER },
    create: {
      id: SEED_BUYER_ID,
      email: 'buyer@liveorder.com',
      password: passwordHash,
      name: 'Khách hàng',
      role: Role.BUYER,
      defaultRecipientName: 'Nguyễn Minh Anh',
      defaultPhone: '0912345678',
      defaultAddress: '12 Nguyễn Văn Bảo, Phường 4, Quận Gò Vấp, TP.HCM',
    },
  });

  // 3. Tạo 30 tài khoản BUYER demo (buyer01..buyer30) cho buổi live đông người xem
  const demoBuyers: Array<{ id: string; email: string }> = [];
  for (let i = 1; i <= 30; i += 1) {
    const suffix = String(i).padStart(2, '0');
    const id = `a0000000-0000-4000-8000-0000000001${suffix}`;
    const email = `buyer${suffix}@liveorder.com`;
    const name = `Khách Demo ${suffix}`;

    const demoBuyer = await prisma.user.upsert({
      where: { email },
      update: { password: passwordHash, name, role: Role.BUYER },
      create: {
        id,
        email,
        password: passwordHash,
        name,
        role: Role.BUYER,
      },
    });
    demoBuyers.push(demoBuyer);
  }

  // 4. Upsert 5 Shop Seller, sản phẩm đa dạng kèm ảnh 3D Cloudinary & bộ chính sách KB đầy đủ
  let totalProductsSeeded = 0;
  let totalKbSeeded = 0;

  for (const shop of SEED_SHOPS) {
    const seller = await prisma.user.upsert({
      where: { email: shop.email },
      update: {
        password: passwordHash,
        name: shop.name,
        role: Role.SELLER,
      },
      create: {
        id: shop.id,
        email: shop.email,
        password: passwordHash,
        name: shop.name,
        role: Role.SELLER,
      },
    });

    for (const item of shop.products) {
      const existing = await prisma.product.findUnique({
        where: { sku: item.sku },
      });

      if (!existing) {
        await prisma.product.create({
          data: {
            sku: item.sku,
            name: item.name,
            price: item.price,
            stock: item.stock,
            imageUrl: item.imageUrl,
            sellerId: seller.id,
          },
        });
      } else {
        await prisma.product.update({
          where: { id: existing.id },
          data: {
            name: item.name,
            imageUrl: item.imageUrl,
            price: existing.price < 50000 ? item.price : existing.price,
            stock: existing.stock <= 0 ? item.stock : existing.stock,
          },
        });
      }
      totalProductsSeeded += 1;
    }

    for (const kb of shop.kbEntries) {
      const existingKb = await prisma.kbEntry.findFirst({
        where: {
          sellerId: seller.id,
          keyword: kb.keyword,
        },
      });

      if (!existingKb) {
        await prisma.kbEntry.create({
          data: {
            sellerId: seller.id,
            keyword: kb.keyword,
            answer: kb.answer,
          },
        });
      } else if (existingKb.answer !== kb.answer) {
        await prisma.kbEntry.update({
          where: { id: existingKb.id },
          data: {
            answer: kb.answer,
            embedding: [],
            embeddingHash: null,
            embeddingModel: null,
          },
        });
      }
      totalKbSeeded += 1;
    }

    console.log(
      `- Shop [${seller.email}] "${seller.name}" (ID: ${seller.id}): ${shop.products.length} SP, ${shop.kbEntries.length} chính sách KB`,
    );
  }

  // 5. Dọn dẹp tài khoản rác mode-test-*@example.invalid trống (nếu có)
  const cleanedTestUsers = await cleanupOrphanModeTestUsers();

  console.log('\nSeeding hoàn tất! Tổng hợp tài khoản & dữ liệu:');
  console.log('- Admin:', admin.email, `(ID: ${admin.id})`);
  console.log('- Buyer:', buyer.email, `(ID: ${buyer.id})`);
  console.log(
    `- Demo Buyers: ${demoBuyers.length} tài khoản (buyer01@liveorder.com .. buyer30@liveorder.com)`,
  );
  console.log(
    `- Tổng số Shop mẫu: ${SEED_SHOPS.length} shop | Tổng sản phẩm có ảnh 3D: ${totalProductsSeeded} | Tổng chính sách KB: ${totalKbSeeded}`,
  );
  if (cleanedTestUsers > 0) {
    console.log(`- Đã dọn ${cleanedTestUsers} tài khoản test rác mode-test-*@example.invalid trống.`);
  }
  console.log('=> Mật khẩu chung cho tất cả tài khoản mẫu: 123456');
}

main()
  .catch((e) => {
    console.error('Lỗi khi seed data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
