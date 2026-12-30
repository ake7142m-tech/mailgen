import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTACT_HANDLE, verifyLoginCredentials } from './auth';

test('contact handle matches requested handle', () => {
  assert.equal(CONTACT_HANDLE, '@255yxtaf');
});

test('accepts only the configured username and password', () => {
  assert.equal(verifyLoginCredentials('user491', 'eZkUdJoZJi3a'), true);
  assert.equal(verifyLoginCredentials(' user491 ', 'eZkUdJoZJi3a'), true);
});

test('rejects wrong username, password, case mismatch, or empty values', () => {
  assert.equal(verifyLoginCredentials('admin', 'eZkUdJoZJi3a'), false);
  assert.equal(verifyLoginCredentials('USER491', 'eZkUdJoZJi3a'), false);
  assert.equal(verifyLoginCredentials('user491', 'wrongpass'), false);
  assert.equal(verifyLoginCredentials('user491', 'ezkudjozji3a'), false);
  assert.equal(verifyLoginCredentials('user491', ''), false);
  assert.equal(verifyLoginCredentials('', 'eZkUdJoZJi3a'), false);
});
