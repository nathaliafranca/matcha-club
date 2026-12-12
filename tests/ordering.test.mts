import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campaignProduct } from '../apps/mobile/src/catalog.ts';
import { changeLine, createOrder, defaultSelection, initialSession, moveBag, orderStatus, parseCash, remainingSeconds, restoreSession, unitPrice, type Checkout } from '../apps/mobile/src/ordering.ts';

const standard = { productId: campaignProduct.id, selection: defaultSelection(campaignProduct), quantity: 1 };
const custom = { ...standard, selection: { size: 'Grande', milk: 'Bebida de aveia', extras: ['Dose extra de matcha'] } };

test('variações têm linhas próprias e usam preço da unidade mais adicionais', () => {
  const bag = changeLine(changeLine([standard], custom, 1), custom, 1);
  assert.deepEqual(bag.map(line => line.quantity), [1, 2]);
  assert.equal(unitPrice(campaignProduct, 'pinheiros', custom.selection), 3500);
  assert.equal(unitPrice(campaignProduct, 'vila-madalena', custom.selection), 3600);
  assert.deepEqual(changeLine(bag, standard, -1), [{ ...custom, quantity: 2 }]);
});

test('adiciona várias unidades da mesma personalização em uma única linha', () => {
  const bag = changeLine([], custom, 3);
  assert.deepEqual(bag, [{ ...custom, quantity: 3 }]);
  assert.deepEqual(changeLine(bag, custom, 2), [{ ...custom, quantity: 5 }]);
});

test('troca de unidade preserva personalizações e bloqueia itens indisponíveis', () => {
  const session = { ...initialSession, bags: { pinheiros: [custom], 'vila-madalena': [custom] } };
  const moved = moveBag(session, 'vila-madalena');
  assert.equal(moved.store, 'vila-madalena');
  assert.deepEqual(moved.bags, { pinheiros: [], 'vila-madalena': [{ ...custom, quantity: 2 }] });
  assert.equal(createOrder(moved, 'MC-VILA', 'Pix', 1000).orders[0]?.totalCents, 7200);
  const blocked = { ...session, bags: { ...session.bags, pinheiros: [{ ...standard, productId: 'matcha-cake' }] } };
  assert.equal(moveBag(blocked, 'vila-madalena'), blocked);
});

test('checkout grava preço e opções, limpa apenas a unidade ativa e evita duplicatas', () => {
  const session = { ...initialSession, bags: { pinheiros: [custom], 'vila-madalena': [standard] } };
  const created = createOrder(session, 'MC-DEMO', 'Pix', 1000);
  assert.deepEqual(created.bags, { pinheiros: [], 'vila-madalena': [standard] });
  assert.equal(created.orders[0]?.totalCents, 3500);
  assert.deepEqual(created.orders[0]?.lines[0]?.options, ['450 ml', 'Bebida de aveia', 'Dose extra de matcha']);
  assert.equal(createOrder(created, 'MC-DEMO', 'Pix', 1000), created);
  assert.equal(createOrder(created, 'MC-OTHER', 'Pix', 1001), created);
  assert.deepEqual(restoreSession(JSON.stringify(created)), created);
  assert.deepEqual(restoreSession(JSON.stringify(created).replace('450 ml', 'Grande')), created);
});

test('preparo começa somente na confirmação do pagamento de teste', () => {
  const session = { ...initialSession, bags: { ...initialSession.bags, pinheiros: [standard] } };
  const pending = createOrder(session, 'MC-DEMO', 'Cartão', 1000).orders[0]!;
  assert.equal(orderStatus(pending, 90_000), 'Aguardando pagamento');
  const paid = { ...pending, payment: { method: 'Cartão', status: 'confirmed', confirmedAt: 90_000 } } as const;
  assert.equal(orderStatus(paid, 90_000), 'Recebido');
  assert.equal(orderStatus(paid, 100_000), 'Em preparo');
  assert.equal(orderStatus(paid, 120_000), 'Pronto para retirada');
  assert.equal(orderStatus({ ...paid, pickedUpAt: 121_000 }, 121_000), 'Retirado');
});

test('entrega em dinheiro valida endereço e troco e avança antes do pagamento na entrega', () => {
  const session = { ...initialSession, bags: { ...initialSession.bags, pinheiros: [standard] } };
  const checkout: Checkout = { fulfillment: 'delivery', address: 'Rua Modelo, 100', cardMode: 'virtual',
    cardLabel: null, changeFor: parseCash('50,00'), account: null };
  assert.equal(parseCash('1,2,3'), null);
  assert.equal(createOrder(session, 'MC-D', 'Dinheiro', 1000, { ...checkout, changeFor: 2000 }), session);
  assert.equal(createOrder(session, 'MC-D', 'Dinheiro', 1000, { ...checkout, address: ' ' }), session);
  const saved = createOrder(session, 'MC-D', 'Dinheiro', 1000, checkout);
  const order = saved.orders[0]!;
  assert.equal(order.payment.status, 'pending');
  assert.equal(orderStatus(order, 11_000), 'Em preparo');
  assert.equal(orderStatus(order, 31_000), 'Saiu para entrega');
  assert.equal(remainingSeconds(order, 31_000), 15);
  assert.equal(orderStatus(order, 46_000), 'Chegando ao endereço');
  assert.equal(orderStatus({ ...order, pickedUpAt: 47_000 }, 47_000), 'Entregue');
  assert.deepEqual(restoreSession(JSON.stringify(saved)), saved);
});
