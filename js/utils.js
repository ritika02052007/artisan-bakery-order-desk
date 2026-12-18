export const ITEMS = ['Sourdough Loaf', 'Croissant', 'Baguette', 'Cinnamon Roll', 'Custom Cake'];

const ANALYTICS_MESSAGE = '[Analytics] User interacted with Static HTML Shell';

export function sanitizeText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/\bon\w+\s*=/gi, '')
    .replace(/[<>&"`]/g, '')
    .replace(/'/g, '\u2019')
    .trim();
}

export function validateOrder(input = {}) {
  const values = {
    name: sanitizeText(input.name),
    item: sanitizeText(input.item),
    quantity: sanitizeText(input.quantity),
    time: sanitizeText(input.time),
    notes: sanitizeText(input.notes),
  };
  const errors = {};
  const quantity = Number(values.quantity);

  if (!values.name) errors.name = 'Enter the customer name.';
  else if (values.name.length > 60) errors.name = 'Use 60 characters or fewer.';
  if (!ITEMS.includes(values.item)) errors.item = 'Choose an item from the list.';
  if (!/^\d+$/.test(values.quantity) || quantity < 1 || quantity > 50) {
    errors.quantity = 'Enter a whole number from 1 to 50.';
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time)) errors.time = 'Choose a pickup time.';
  if (values.notes.length > 200) errors.notes = 'Use 200 characters or fewer.';

  const valid = Object.keys(errors).length === 0;
  return { valid, errors, values: valid ? { ...values, quantity } : values };
}

export function filterOrders(orders, query) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return [...orders];
  return orders.filter((o) => o.name.toLowerCase().includes(q) || o.item.toLowerCase().includes(q));
}

export function logAnalytics() {
  console.log(ANALYTICS_MESSAGE);
}
