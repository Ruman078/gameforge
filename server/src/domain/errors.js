export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const missing = () => new ApiError(404, 'NOT_FOUND', 'The requested resource was not found.');
export const invalid = message => new ApiError(400, 'INVALID_INPUT', message);
export const conflict = () => new ApiError(409, 'REVISION_CONFLICT', 'Another session saved a newer revision. Reload the project to continue.');
