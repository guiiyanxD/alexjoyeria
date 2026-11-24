export abstract class DomainException extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, string[]>;

  protected constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationDomainException extends DomainException {
  constructor(
    message = 'Los datos enviados no son válidos',
    details?: Record<string, string[]>,
  ) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedDomainException extends DomainException {
  constructor(
    message = 'No autorizado',
    code = 'UNAUTHORIZED',
  ) {
    super(message, 401, code);
  }
}

export class ForbiddenDomainException extends DomainException {
  constructor(
    message = 'No tienes permisos para realizar esta acción',
    code = 'FORBIDDEN',
  ) {
    super(message, 403, code);
  }
}

export class NotFoundDomainException extends DomainException {
  constructor(
    message = 'Recurso no encontrado',
    code = 'NOT_FOUND',
  ) {
    super(message, 404, code);
  }
}

export class ConflictDomainException extends DomainException {
  constructor(
    message = 'El recurso ya existe o entra en conflicto con el estado actual',
    code = 'CONFLICT',
  ) {
    super(message, 409, code);
  }
}

export class UnprocessableDomainException extends DomainException {
  constructor(
    message = 'Operación no procesable',
    code = 'UNPROCESSABLE_ENTITY',
  ) {
    super(message, 422, code);
  }
}
