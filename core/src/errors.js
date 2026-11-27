// Ühine veamudel. Iga protokoll teisendab selle oma kujule (vt README "Veahaldus"):
// REST: HTTP staatus + {"error": {...}}, GraphQL: errors[].extensions, gRPC: status code, SOAP: Fault.

export const ErrorCode = Object.freeze({
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
});

export const HTTP_STATUS = Object.freeze({
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
});

export class ApiError extends Error {
  constructor(code, message, field = null) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.field = field;
  }

  toJSON() {
    return { code: this.code, message: this.message, field: this.field };
  }
}

export const validationError = (message, field) => new ApiError(ErrorCode.VALIDATION_ERROR, message, field);
export const notFound = (message) => new ApiError(ErrorCode.NOT_FOUND, message);
export const conflict = (message) => new ApiError(ErrorCode.CONFLICT, message);
