// Injectable: đánh dấu class có thể inject vào constructor class khác; đăng ký vào DI container.
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  // getHello: “nghiệp vụ” thuần — không biết HTTP; có thể gọi DB, API khác sau này.
  getHello(): string {
    // Giá trị trả về sẽ được controller đưa lên response body (qua Nest serializer).
    return 'Hello World!';
  }
}
