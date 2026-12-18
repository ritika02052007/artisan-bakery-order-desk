import { fakeFetchOrders, setFailures } from './data.js';
import { validateOrder, filterOrders, logAnalytics } from './utils.js';

const FIELDS = ['name', 'item', 'quantity', 'time', 'notes'];

function make(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function initApp(doc = document, { delay = 1500 } = {}) {
  const list = doc.getElementById('order-list');
  const feedback = doc.getElementById('feedback');
  const search = doc.getElementById('search');
  const form = doc.getElementById('order-form');
  const confirmation = doc.getElementById('confirmation');

  let orders = [];
  let nextId = 2001;
  let loading = false;
  let failed = false;
  let searchTimer;

  function renderOrder(order) {
    const item = make(doc, 'li', 'order');
    const body = make(doc, 'div', 'order-body');
    body.append(
      make(doc, 'p', 'order-customer', order.name),
      make(doc, 'p', null, `${order.quantity} \u00d7 ${order.item}`),
      make(doc, 'p', 'order-meta', order.notes || 'No notes'),
      make(doc, 'p', 'order-meta', `Order #${order.id}`),
    );
    item.append(make(doc, 'p', 'order-time', order.time), body);
    return item;
  }

  function renderFeedback(visibleCount) {
    const row = make(doc, 'div', 'feedback-inner');
    if (loading) {
      const spinner = make(doc, 'span', 'spinner');
      spinner.setAttribute('aria-hidden', 'true');
      row.append(spinner, make(doc, 'p', null, 'Loading orders\u2026'));
    } else if (failed) {
      const retry = make(doc, 'button', 'button button-secondary', 'Retry');
      retry.type = 'button';
      retry.addEventListener('click', load);
      row.append(make(doc, 'p', null, 'Could not load orders. Check your connection and try again.'), retry);
    } else if (visibleCount === 0) {
      row.append(make(doc, 'p', null, 'No data found. Try a different search or add a new order.'));
    } else {
      feedback.replaceChildren();
      return;
    }
    feedback.replaceChildren(row);
  }

  function render() {
    const visible = filterOrders(orders, search.value);
    list.setAttribute('aria-busy', String(loading));
    list.replaceChildren(...visible.map(renderOrder));
    renderFeedback(visible.length);
  }

  function load() {
    loading = true;
    failed = false;
    render();
    return fakeFetchOrders(delay)
      .then((data) => { orders = [...orders, ...data]; })
      .catch(() => { failed = true; })
      .finally(() => { loading = false; render(); });
  }

  function clearErrors() {
    FIELDS.forEach((key) => {
      doc.getElementById(`f-${key}`).removeAttribute('aria-invalid');
      const error = doc.getElementById(`f-${key}-error`);
      error.textContent = '';
      error.hidden = true;
    });
  }

  function showErrors(errors) {
    FIELDS.filter((key) => errors[key]).forEach((key) => {
      doc.getElementById(`f-${key}`).setAttribute('aria-invalid', 'true');
      const error = doc.getElementById(`f-${key}-error`);
      error.textContent = `Error: ${errors[key]}`;
      error.hidden = false;
    });
    const first = FIELDS.find((key) => errors[key]);
    if (first) doc.getElementById(`f-${first}`).focus();
  }

  search.addEventListener('input', () => {
    render();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (search.value.trim()) logAnalytics();
    }, 400);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearErrors();
    confirmation.textContent = '';
    const { valid, errors, values } = validateOrder(Object.fromEntries(new FormData(form)));
    if (!valid) {
      showErrors(errors);
      return;
    }
    const order = { id: nextId, ...values };
    nextId += 1;
    orders.unshift(order);
    form.reset();
    search.value = '';
    render();
    confirmation.textContent = `Order #${order.id} for ${order.name} added.`;
    confirmation.focus();
    logAnalytics();
  });

  const ready = load();
  return { ready, load, getOrders: () => [...orders] };
}

if (typeof document !== 'undefined' && document.body?.dataset.autoinit === 'true') {
  const failures = Number(new URLSearchParams(window.location.search).get('fail'));
  if (failures > 0) setFailures(failures);
  initApp(document);
}
