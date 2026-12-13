import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { createEventRepository } from '../repositories/event.repository.js';
import { createEventService } from '../services/event.service.js';
import { createEventController } from '../controllers/event.controller.js';

export function createEventRouter({ db, jwtSecret }) {
  const router = Router();

  const eventRepository = createEventRepository(db);
  const eventService = createEventService({ eventRepository });
  const controller = createEventController(eventService);

  router.use(authenticate(jwtSecret));

  router.post('/', authorize('admin'), controller.create);
  router.get('/', controller.list);
  router.get('/search', controller.search);

  router.put('/:id', authorize('admin'), controller.update);
  router.delete('/:id', authorize('admin'), controller.remove);

  return router;
}
