import { GraphQLError } from 'graphql';

type ErrorCode =
  | 'BAD_USER_INPUT'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'INTERNAL_SERVER_ERROR'
  | 'CONFLICT';

export class AppError extends GraphQLError {
  constructor(message: string, code: ErrorCode, extensions?: Record<string, unknown>) {
    super(message, {
      extensions: {
        code,
        ...extensions,
      },
    });
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, identifier?: string) {
    super(
      identifier
        ? `${entity} with identifier "${identifier}" not found`
        : `${entity} not found`,
      'NOT_FOUND',
    );
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fields?: Record<string, string>) {
    super(message, 'BAD_USER_INPUT', fields ? { fields } : undefined);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'You must be logged in to perform this action') {
    super(message, 'UNAUTHENTICATED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 'FORBIDDEN');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 'CONFLICT');
  }
}
