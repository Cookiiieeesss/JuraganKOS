import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { getDatabaseSslOptions, isTransientDbError, publicPlayer } = require('../api/_lib.js');

test('database TLS requires the Supabase PEM CA and verifies the server certificate', () => {
  const previous = process.env.DATABASE_SSL_CA;
  try {
    delete process.env.DATABASE_SSL_CA;
    assert.throws(() => getDatabaseSslOptions(), /DATABASE_SSL_CA/);

    process.env.DATABASE_SSL_CA = '-----BEGIN CERTIFICATE-----\\nroot\\n-----END CERTIFICATE-----';
    assert.deepEqual(getDatabaseSslOptions(), {
      ca: '-----BEGIN CERTIFICATE-----\nroot\n-----END CERTIFICATE-----',
      rejectUnauthorized: true
    });
  } finally {
    if (previous === undefined) delete process.env.DATABASE_SSL_CA;
    else process.env.DATABASE_SSL_CA = previous;
  }
});

test('only the specified verified Google account receives supporter billboard eligibility without exposing its email', () => {
  const eligible = publicPlayer({
    player_id: 'google:test-player',
    provider: 'google',
    display_name: 'Player',
    email: 'RFQY.ADTYAA@GMAIL.COM',
    save: null
  });
  const guest = publicPlayer({ player_id: 'guest:test', provider: 'guest', display_name: 'Guest', email: null, save: null });
  const otherGoogle = publicPlayer({ player_id: 'google:other', provider: 'google', display_name: 'Other', email: 'other@gmail.com', save: null });

  assert.equal(eligible.supporterBillboardEligible, true);
  assert.equal(guest.supporterBillboardEligible, false);
  assert.equal(otherGoogle.supporterBillboardEligible, false);
  assert.equal(Object.hasOwn(eligible, 'email'), false);
});

test('transient Postgres connection errors are recognized for automatic pool reset and retry', () => {
  assert.equal(isTransientDbError(new Error('Connection aborted')), true);
  assert.equal(isTransientDbError(new Error('Connection terminated unexpectedly')), true);
  assert.equal(isTransientDbError({ code: 'ECONNRESET' }), true);
  assert.equal(isTransientDbError({ code: 'ECONNABORTED' }), true);
  assert.equal(isTransientDbError({ code: '57P01' }), true);
  assert.equal(isTransientDbError(new Error('Saldo emas tidak valid')), false);
});
