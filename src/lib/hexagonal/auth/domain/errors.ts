export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class UserAlreadyExistsError extends DomainError {
  constructor() {
    super("USER_ALREADY_EXISTS");
  }
}

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super("INVALID_CREDENTIALS");
  }
}

export class RefreshTokenInvalidError extends DomainError {
  constructor() {
    super("REFRESH_TOKEN_INVALID");
  }
}

export class RefreshTokenExpiredError extends DomainError {
  constructor() {
    super("REFRESH_TOKEN_EXPIRED");
  }
}

export class RefreshTokenReuseDetectedError extends DomainError {
  constructor() {
    super("REFRESH_TOKEN_REUSE_DETECTED");
  }
}

export class RegisterUserError extends DomainError {
  constructor() {
    super("ERROR_REGISTER_USER");
  }
}

export class JwtValidatorError extends DomainError {
  constructor(message?: string) {
    super(message ?? "JWT_VALIDATOR_ERROR");
  }
}
