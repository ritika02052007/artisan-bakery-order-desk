export const seedOrders = [
  { id: 1001, name: 'Maria Lopez', item: 'Sourdough Loaf', quantity: 2, time: '07:30', notes: 'Sliced, please.' },
  { id: 1002, name: 'Daniel Chen', item: 'Croissant', quantity: 12, time: '08:00', notes: 'Office breakfast.' },
  { id: 1003, name: 'Priya Nair', item: 'Custom Cake', quantity: 1, time: '12:15', notes: 'Message: Happy Birthday Asha.' },
  { id: 1004, name: 'Tom Becker', item: 'Baguette', quantity: 4, time: '16:45', notes: '' },
  { id: 1005, name: 'Aisha Khan', item: 'Cinnamon Roll', quantity: 6, time: '17:30', notes: 'Pick up at side door.' },
];

let remainingFailures = 0;

export function setFailures(count) {
  remainingFailures = count;
}

export function fakeFetchOrders(delay = 1500) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (remainingFailures > 0) {
        remainingFailures -= 1;
        reject(new Error('Network error'));
        return;
      }
      resolve(seedOrders.map((order) => ({ ...order })));
    }, delay);
  });
}
