import { Request, Response, NextFunction } from 'express';
import { ZodType } from 'zod';

import { ApiError } from '@/utils/ApiError';

export const validate = (schema: ZodType) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error: any) {
      const fieldErrors: Record<string, string[]> = {};
      const issues = error.issues || error.errors || [];

      for (const issue of issues) {
        const path = issue.path.length > 0 ? issue.path.join('.') : 'body';

        if (!fieldErrors[path]) {
          fieldErrors[path] = [];
        }

        fieldErrors[path].push(issue.message);
      }

      next(ApiError.badRequest('Validation failed', fieldErrors));
    }
  };
};
