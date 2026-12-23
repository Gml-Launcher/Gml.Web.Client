import { base64UrlDecode, isTokenExpired } from '@/shared/lib/utils';
import Cookies from 'js-cookie';

import { ApiUserBaseEntity, UserBaseEntity } from '@/shared/api/contracts';

export const getStorageProfile = () => {
  const profile = Cookies.get('profile');

  try {
    return profile ? (JSON.parse(profile) as UserBaseEntity) : null;
  } catch {
    return null;
  }
};

export const setStorageProfile = (apiProfile: ApiUserBaseEntity) => {
  const previous = getStorageProfile();
  const sameUser = previous?.sub && previous.sub === apiProfile.sub ? previous : null;
  const profile: UserBaseEntity = {
    sub: apiProfile.sub,
    name:
      apiProfile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
      sameUser?.name ??
      '',
    email:
      apiProfile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
      sameUser?.email ??
      '',
    role: apiProfile['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
    exp: apiProfile.exp,
    perm: apiProfile.perm,
  };

  Cookies.set('profile', JSON.stringify(profile), {
    path: '/',
    sameSite: 'lax',
    expires: 1,
  });
};

export const removeStorageProfile = () => Cookies.remove('profile');

export const getStorageAccessToken = () => Cookies.get('accessToken') || null;

export const setStorageAccessToken = (token: string) => {
  Cookies.set('accessToken', token, {
    path: '/',
    sameSite: 'lax',
    expires: 1,
  });
};

export const removeStorageTokens = () => Cookies.remove('accessToken');

export function saveSession(token: string) {
  if (isTokenExpired(token)) throw new Error('Недействительный токен');
  setStorageProfile(JSON.parse(base64UrlDecode(token.split('.')[1])));
  setStorageAccessToken(token);
}
