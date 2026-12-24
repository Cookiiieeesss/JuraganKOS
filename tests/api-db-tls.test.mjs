import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { getDatabaseSslOptions } = require('../api/_lib.js');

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
