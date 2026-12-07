import { HttpError } from '../utils/HttpError.js';

export function notFoundHandler(_req, _res, next) {
  next(new HttpError(404, 'Route not found.'));
}

export function errorHandler(error, req, res, _next) {
  const candidateStatus = error.statusCode
    ?? error.status
    ?? (error.name === 'ValidationError' || error.name === 'CastError' ? 400 : undefined)
    ?? (error.code === 11000 ? 409 : undefined);
  const statusCode =
    Number.isInteger(candidateStatus) && candidateStatus >= 400 && candidateStatus <= 599
      ? candidateStatus
      : 500;
  const message = error.code === 11000
    ? 'A record with the supplied unique value already exists.'
    : error.name === 'ValidationError' || error.name === 'CastError'
      ? 'The submitted data is invalid.'
      : statusCode >= 500
    ? 'An unexpected server error occurred.'
    : error.type === 'entity.parse.failed'
      ? 'Invalid JSON request body.'
      : error.message;

  if (statusCode >= 500) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'http.error',
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        statusCode,
        errorName: error.name,
        errorMessage: error.message,
      }),
    );
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors: error.details ?? [],
  });
}
