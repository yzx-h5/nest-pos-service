export class AuthError extends Error {
  constructor(message: string, public statusCode: number = 400) {
    super(message);
    this.name = 'AuthError';
  }
}

export class UserNotFoundError extends AuthError {
  constructor(message: string = 'User not found') {
    super(message, 404);
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor(message: string = 'Invalid credentials') {
    super(message, 401);
  }
}

export class EmailAlreadyRegisteredError extends AuthError {
  constructor(message: string = 'Email already registered') {
    super(message, 409);
  }
}

export class AccountBannedError extends AuthError {
  constructor(message: string = 'Account has been banned') {
    super(message, 403);
  }
} 