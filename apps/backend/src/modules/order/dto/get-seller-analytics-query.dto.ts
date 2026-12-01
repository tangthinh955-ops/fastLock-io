import { Type } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';

export type AnalyticsRangeDays = 7 | 14 | 30;

export class GetSellerAnalyticsQueryDto {
    @IsOptional()
    @Type(() => Number)
    @IsIn([7, 14, 30], { message: 'Kỳ báo cáo chỉ hỗ trợ 7, 14 hoặc 30 ngày' })
    days?: AnalyticsRangeDays = 7;
}
