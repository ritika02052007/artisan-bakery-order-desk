// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { sanitizeText, validateOrder, filterOrders } from '../js/utils.js';
import { setFailures } from '../js/data.js';
import { initApp } from '../js/app.js';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const parsed = new DOMParser().parseFromString(html, 'text/html');
const ANALYTICS = '[Analytics] User interacted with Static HTML Shell';

const valid = { name: 'Sam Rivera', item: 'Baguette', quantity: '3', time: '09:30', notes: 'Extra crusty' };
const $ = (id) => document.getElementById(id);

function mount() {
  document.body.innerHTML = parsed.body.innerHTML;
  return initApp(document, { delay: 0 });
}

function fillAndSubmit(values) {
  $('f-name').value = values.name;
  $('f-item').value = values.item;
  $('f-quantity').value = values.quantity;
  $('f-time').value = values.time;
  $('f-notes').value = values.notes;
  $('order-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

beforeEach(() => setFailures(0));
afterEach(() => vi.restoreAllMocks());

describe('sanitizeText', () => {
  it('removes script tags and event handlers', () => {
    expect(sanitizeText('<script>alert(1)</script>')).not.toContain('<');
    expect(sanitizeText('<img src=x onerror=alert(1)>')).not.toMatch(/onerror|</i);
    expect(sanitizeText('x onerror=alert(1)')).not.toMatch(/onerror/i);
  });
  it('removes quotes, ampersands and backticks, and trims', () => {
    expect(sanitizeText('  "a" & `b` \'c\'  ')).not.toMatch(/["&`']/);
    expect(sanitizeText(null)).toBe('');
  });
});

describe('validateOrder', () => {
  it('accepts a valid order and returns a numeric quantity', () => {
    const result = validateOrder(valid);
    expect(result.valid).toBe(true);
    expect(result.values.quantity).toBe(3);
  });
  it('rejects an empty name', () => {
    expect(validateOrder({ ...valid, name: '   ' }).errors.name).toBeTruthy();
  });
  it.each(['0', '51', 'abc', '2.5', ''])('rejects quantity %s', (quantity) => {
    expect(validateOrder({ ...valid, quantity }).errors.quantity).toBeTruthy();
  });
  it('rejects a missing time and an unknown item', () => {
    const { errors } = validateOrder({ ...valid, time: '', item: '' });
    expect(errors.time).toBeTruthy();
    expect(errors.item).toBeTruthy();
  });
  it('rejects notes over 200 characters', () => {
    expect(validateOrder({ ...valid, notes: 'a'.repeat(201) }).errors.notes).toBeTruthy();
  });
});

describe('filterOrders', () => {
  const orders = [
    { name: 'Maria Lopez', item: 'Croissant' },
    { name: 'Tom Becker', item: 'Baguette' },
  ];
  it('matches on customer or item', () => {
    expect(filterOrders(orders, 'tom')).toHaveLength(1);
    expect(filterOrders(orders, 'CROISSANT')).toHaveLength(1);
  });
  it('returns an empty array when nothing matches', () => {
    expect(filterOrders(orders, 'zzz')).toEqual([]);
  });
});

describe('page behavior', () => {
  it('shows a loading indicator during the fetch and hides it afterwards', async () => {
    const app = mount();
    expect($('feedback').textContent).toContain('Loading orders');
    expect($('order-list').getAttribute('aria-busy')).toBe('true');
    await app.ready;
    expect($('feedback').textContent).not.toContain('Loading');
    expect($('order-list').getAttribute('aria-busy')).toBe('false');
    expect($('order-list').children.length).toBe(5);
  });

  it('shows "No data found" when a search has no results', async () => {
    const app = mount();
    await app.ready;
    $('search').value = 'zzzz';
    $('search').dispatchEvent(new Event('input', { bubbles: true }));
    expect($('feedback').textContent).toContain('No data found');
  });

  it('shows an error with Retry when the fetch fails, then recovers', async () => {
    setFailures(1);
    const app = mount();
    await app.ready;
    const retry = $('feedback').querySelector('button');
    expect(retry.textContent).toBe('Retry');
    retry.click();
    await vi.waitFor(() => expect($('order-list').children.length).toBe(5));
  });

  it('blocks an invalid submit and marks the fields', async () => {
    const app = mount();
    await app.ready;
    fillAndSubmit({ ...valid, name: '', quantity: '99' });
    expect($('order-list').children.length).toBe(5);
    expect($('f-name').getAttribute('aria-invalid')).toBe('true');
    expect($('f-quantity').getAttribute('aria-invalid')).toBe('true');
    expect($('f-name-error').textContent).toContain('Enter the customer name');
    expect(document.activeElement).toBe($('f-name'));
  });

  it('adds one order and logs the analytics ping on a valid submit', async () => {
    const app = mount();
    await app.ready;
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    fillAndSubmit(valid);
    expect($('order-list').children.length).toBe(6);
    expect($('order-list').firstChild.textContent).toContain('Sam Rivera');
    expect(log).toHaveBeenCalledWith(ANALYTICS);
  });

  it('renders user text as text, not markup', async () => {
    const app = mount();
    await app.ready;
    vi.spyOn(console, 'log').mockImplementation(() => {});
    fillAndSubmit({ ...valid, name: '<b>Bold</b>' });
    expect($('order-list').querySelector('b')).toBeNull();
  });
});

describe('accessibility basics', () => {
  it('labels every form control', () => {
    parsed.querySelectorAll('input, select, textarea').forEach((control) => {
      expect(parsed.querySelector(`label[for="${control.id}"]`)).not.toBeNull();
    });
  });
  it('has one h1, a main landmark and a language', () => {
    expect(parsed.querySelectorAll('h1')).toHaveLength(1);
    expect(parsed.querySelector('main')).not.toBeNull();
    expect(parsed.documentElement.lang).toBe('en');
  });
});
