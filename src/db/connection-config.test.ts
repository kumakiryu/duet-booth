import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isCloudSqlUnixSocket,
  isUnixSocketHost,
  resolveDbSchemaName,
  resolveDbSslOption,
} from './connection-config';

test('resolveDbSslOption always disables SSL for Unix domain sockets even when SQL_SSL is set', () => {
  assert.equal(isUnixSocketHost('/cloudsql/project:region:instance'), true);
  assert.equal(isCloudSqlUnixSocket('/cloudsql/project:region:instance'), true);
  assert.equal(resolveDbSslOption('/cloudsql/project:region:instance', 'no-verify'), undefined);
  assert.equal(resolveDbSslOption('/cloudsql/project:region:instance', 'true'), undefined);
  assert.equal(resolveDbSslOption('/cloudsql/project:region:instance', 'require'), undefined);
  assert.equal(resolveDbSslOption('/var/run/postgresql', 'no-verify'), undefined);
});

test('resolveDbSslOption honors SQL_SSL for external TCP PostgreSQL hosts', () => {
  assert.deepEqual(
    resolveDbSslOption('aws-0-ap-southeast-1.pooler.supabase.com', 'no-verify'),
    { rejectUnauthorized: false }
  );
  assert.deepEqual(
    resolveDbSslOption('db.example.com', 'true'),
    { rejectUnauthorized: true }
  );
  assert.deepEqual(
    resolveDbSslOption('db.example.com', 'require'),
    { rejectUnauthorized: true }
  );
  assert.equal(resolveDbSslOption('db.example.com', 'false'), undefined);
  assert.equal(resolveDbSslOption('db.example.com', ''), undefined);
});

test('resolveDbSchemaName uses public on Unix sockets and preserves duetbooth on external hosts', () => {
  assert.equal(
    resolveDbSchemaName('duetbooth', '/cloudsql/project:region:instance'),
    'public'
  );
  assert.equal(
    resolveDbSchemaName('duetbooth', '/var/run/postgresql'),
    'public'
  );
  assert.equal(
    resolveDbSchemaName(undefined, '/cloudsql/project:region:instance'),
    'public'
  );
  assert.equal(
    resolveDbSchemaName('duetbooth', 'aws-0-ap-southeast-1.pooler.supabase.com'),
    'duetbooth'
  );
  assert.equal(
    resolveDbSchemaName(undefined, 'aws-0-ap-southeast-1.pooler.supabase.com'),
    'duetbooth'
  );
  assert.equal(
    resolveDbSchemaName('custom_app', 'db.example.com'),
    'custom_app'
  );
  assert.throws(() => resolveDbSchemaName('bad-schema!', 'db.example.com'));
});
