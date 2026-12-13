export function createEventService({ eventRepository }) {
  return {
    create(event) {
      return eventRepository.create(event);
    },

    list() {
      return eventRepository.search();
    },

    search(filters) {
      return eventRepository.search(filters);
    },
  };
}
