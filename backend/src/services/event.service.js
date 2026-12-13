export function createEventService({ eventRepository }) {
  return {
    create(event) {
      return eventRepository.create(event);
    },
  };
}
