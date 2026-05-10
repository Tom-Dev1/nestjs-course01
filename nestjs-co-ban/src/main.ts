// NestFactory: lớp “xưởng” tạo instance ứng dụng Nest (HTTP server, DI container, lifecycle).
import { NestFactory } from '@nestjs/core';
// AppModule: module gốc — mọi controller/provider được khai báo từ đây (hoặc module con import vào).
import { AppModule } from './app.module';

// bootstrap: hàm khởi động async vì create() và listen() đều trả Promise (bất đồng bộ I/O).
async function bootstrap() {
  // NestFactory.create(AppModule): dựng app, quét decorator (@Module, @Controller...), dựng cây DI.
  const app = await NestFactory.create(AppModule);
  // listen(port): bắt đầu lắng nghe HTTP; PORT từ env (hosting) hoặc mặc định 3000 khi dev.
  await app.listen(process.env.PORT ?? 3000);
}
// Gọi bootstrap ngay: entrypoint của Node (tương đương main() trong nhiều ngôn ngữ).
bootstrap();
