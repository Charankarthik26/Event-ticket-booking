import jwt from 'jsonwebtoken';

export function authenticate(jwtSecret) {
  return (req, res, next) => {
    const header = req.headers.authorization;

    const unauthorized = () =>
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Valid authentication is required',
        },
      });

    const match = header?.match(/^Bearer ([^\s]+)$/i);

    if (!match) {
      return unauthorized();
    }

    try {
      const payload = jwt.verify(match[1], jwtSecret, {
        algorithms: ['HS256'],
      });

      const id = Number(payload.sub);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        !['customer', 'admin'].includes(payload.role) ||
        !Number.isFinite(payload.exp)
      ) {
        return unauthorized();
      }

      req.user = {
        id,
        role: payload.role,
      };
    } catch {
      return unauthorized();
    }

    return next();
  };
}
