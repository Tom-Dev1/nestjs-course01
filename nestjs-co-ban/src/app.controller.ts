// Controller: định nghĩa HTTP routes; Get: decorator cho method GET.
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

// @Controller(): prefix route rỗng → path theo method, ví dụ GET "/" .
@Controller()
export class AppController {
  // constructor injection: Nest tự inject AppService vì nó đã là provider trong AppModule.
  // private readonly: tạo field class, chỉ gán một lần, dùng nội bộ controller.
  constructor(private readonly appService: AppService) {}

  // @Get(): route GET tại "/" (kết hợp prefix của @Controller).
  @Get()
  // getHello: handler trả string; có thể trả object/array → Nest serialize JSON.
  getHello(): string {
    // Ủy quyền logic nghiệp vụ cho service — controller mỏng, dễ test.
    return this.appService.getHello();
  }
}
