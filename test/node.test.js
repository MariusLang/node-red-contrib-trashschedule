const trashscheduleNode = require('../trashschedule');

function createNode(config) {
  let Constructor;
  const handlers = {};
  const send = jest.fn();
  const RED = {
    nodes: {
      createNode(node) {
        Object.assign(node, {
          send,
          on: (event, handler) => { handlers[event] = handler; },
        });
      },
      registerType(name, type) { Constructor = type; },
    },
  };
  trashscheduleNode(RED);
  // eslint-disable-next-line no-new
  new Constructor(config);
  return { handlers, send };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2030, 0, 10, 8, 59));
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

const malformed = [
  ['missing', undefined],
  ['null', null],
  ['a string', 'Restmüll'],
  ['an object', {}],
  ['an array with null entries', [null, undefined]],
  ['an array mixing null and valid entries', [null, {
    name: 'Papier', day: 12, month: 1, year: 2030,
  }, null]],
];

describe.each(malformed)('trashschedule config that is %s', (label, value) => {
  test('does not throw on input', () => {
    const { handlers } = createNode({ trashschedule: value, skipHour: 12 });

    expect(() => handlers.input({ payload: 'go' })).not.toThrow();
  });

  test('does not throw on the timer tick', () => {
    createNode({ trashschedule: value, skipHour: 12 });

    expect(() => jest.advanceTimersByTime(60000)).not.toThrow();
  });
});

test('sends the next event for a valid schedule', () => {
  const event = {
    name: 'Papier', day: 12, month: 1, year: 2030,
  };
  const { handlers, send } = createNode({ trashschedule: [event], skipHour: 12 });

  handlers.input({ payload: 'checkTrashschedule' });

  expect(send).toHaveBeenCalledWith([{ payload: { ...event, daysLeft: 2 } }, null, null]);
});

test('close leaves no timers', () => {
  const { handlers } = createNode({ trashschedule: [], skipHour: 12 });

  handlers.close();

  expect(jest.getTimerCount()).toBe(0);
});
