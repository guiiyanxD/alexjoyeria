import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
import { ZodError, ZodSchema } from 'zod';
import { ValidationDomainException } from '../../domain/domain.exception';

@Injectable()
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T>) {}

  transform(value: unknown, _metadata: ArgumentMetadata): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new ValidationDomainException(
        'Error de validación en los datos enviados',
        this.formatZodErrors(result.error),
      );
    }
    return result.data;
  }

  private formatZodErrors(error: ZodError): Record<string, string[]> {
    const details: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.length > 0 ? issue.path.join('.') : '_root';
      const existing = details[key] ?? [];
      existing.push(issue.message);
      details[key] = existing;
    }
    return details;
  }
}
