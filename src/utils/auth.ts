import { simpleLocalHash } from './emailGenerator';

export const CONTACT_HANDLE = '@255yxtaf';

const ALLOWED_USERNAME = 'user491';
const ALLOWED_PASSWORD_HASH = '974a02d8';

export function verifyLoginCredentials(username: string, password: string): boolean {
  const normalizedUser = username.trim();
  if (normalizedUser !== ALLOWED_USERNAME) return false;
  if (!password) return false;
  return simpleLocalHash(password) === ALLOWED_PASSWORD_HASH;
}
