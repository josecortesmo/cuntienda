import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

type RequestLike = {
  method: string;
  originalUrl?: string;
  url: string;
  headers: Record<string, string | string[] | undefined>;
  correlationId?: string;
};

type ResponseLike = {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
};

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestLike>();
    const response = context.switchToHttp().getResponse<ResponseLike>();

    const headerValue = request.headers['x-correlation-id'];
    const correlationId =
      typeof headerValue === 'string' && headerValue.length > 0 ? headerValue : randomUUID();

    request.correlationId = correlationId;
    response.setHeader('x-correlation-id', correlationId);

    const startedAt = Date.now();

    return next.handle().pipe(
      finalize(() => {
        const elapsed = Date.now() - startedAt;
        this.logger.log(
          `${request.method} ${request.originalUrl ?? request.url} ${response.statusCode} ${elapsed}ms cid=${correlationId}`,
        );
      }),
    );
  }
}
