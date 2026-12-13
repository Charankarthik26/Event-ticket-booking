import { createEventSchema, searchEventSchema } from '../validators/event.validator.js';

export function createEventController(eventService) {
  return {
    create(req, res, next) {
      const result = createEventSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid event details',
          },
        });
      }

      try {
        const event = eventService.create(result.data);

        return res.status(201).json({ event });
      } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          return res.status(409).json({
            error: {
              code: 'EVENT_CODE_EXISTS',
              message: 'Event code already exists',
            },
          });
        }

        return next(error);
      }
    },

    list(_req, res, next) {
      try {
        return res.status(200).json({
          events: eventService.list(),
        });
      } catch (error) {
        return next(error);
      }
    },

    search(req, res, next) {
      const result = searchEventSchema.safeParse(req.query);

      if (!result.success) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid search filters',
          },
        });
      }

      try {
        return res.status(200).json({
          events: eventService.search(result.data),
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}
