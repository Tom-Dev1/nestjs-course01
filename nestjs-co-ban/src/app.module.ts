// Module: decorator đánh dấu class là một “khối” ứng dụng — gom routes, service, cấu hình.
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

// @Module({...}): metadata Nest đọc lúc compile/design time để wiring dependency.
@Module({
  // imports: các module khác cần đưa vào (DB, Config, Auth...); rỗng = chỉ dùng phần cốt lõi.
  imports: [],
  // controllers: lớp nhận HTTP, ánh xạ path + method → hàm xử lý (handler).
  controllers: [AppController],
  // providers: class có thể inject (@Injectable); Nest tạo instance và chia sẻ theo scope mặc định (singleton).
  providers: [AppService],
  // exports: (chưa dùng) khai báo provider nào “public” cho module khác import.
})
// export class AppModule: module gốc được truyền vào NestFactory.create().
export class AppModule {}
