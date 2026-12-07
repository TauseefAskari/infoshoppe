import { HttpError } from '../utils/HttpError.js';

export function validateRequest(schemas) {
  return (req, _res, next) => {
    const parsedParts = {};
    const errors = [];

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part]);
      if (result.success) {
        parsedParts[part] = result.data;
      } else {
        errors.push(
          ...result.error.issues.map((issue) => ({
            path: [part, ...issue.path].join('.'),
            message: issue.message,
          })),
        );
      }
    }

    if (errors.length > 0) {
      return next(new HttpError(400, 'Request validation failed.', errors));
    }

    req.validated = parsedParts;
    return next();
  };
}
