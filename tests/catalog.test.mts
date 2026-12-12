import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categories, filterProducts, products, stores } from '../apps/mobile/src/catalog.ts';

test('cada produto tem identificador único e oferta em ambas as unidades', () => {
  assert.equal(products.length, 12);
  assert.equal(new Set(products.map(product => product.id)).size, products.length);
  for (const product of products) {
    assert.ok(categories.some(category => category.name === product.category));
    for (const store of stores) {
      const offer = product.offers[store.id];
      assert.ok(Number.isInteger(offer.priceCents) && offer.priceCents > 0);
      assert.equal(typeof offer.available, 'boolean');
    }
  }
});

test('busca combina filtro, normalização e estado vazio', () => {
  assert.deepEqual(filterProducts('  CAFE  ', 'Cafés').map(product => product.id),
    ['iced-latte', 'cappuccino', 'espresso', 'cold-brew']);
  assert.deepEqual(filterProducts('matcha', 'Doces').map(product => product.id), ['matcha-cake']);
  assert.deepEqual(filterProducts('', 'Chás'), []);
});

test('segundo ponto de retirada tem preço e disponibilidade próprios', () => {
  const cake = products.find(product => product.id === 'matcha-cake');
  assert.ok(cake);
  assert.notEqual(cake.offers.pinheiros.priceCents, cake.offers['vila-madalena'].priceCents);
  assert.equal(cake.offers.pinheiros.available, true);
  assert.equal(cake.offers['vila-madalena'].available, false);
});
