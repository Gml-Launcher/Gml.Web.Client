import { $api } from '@/services/api.service';
import {
  ApiPostSignInRequest,
  ApiPostSignInResponse,
  TPostSignUpRequest,
  TPostSignUpResponse,
} from '@/shared/api/contracts';
import { removeStorageTokens, removeStorageProfile, saveSession } from './AuthTokenService';

class AuthService {
  private BASE_URL = '/users';

  async signUp(body: TPostSignUpRequest): Promise<TPostSignUpResponse> {
    const { data } = await $api.post<TPostSignUpResponse>(`${this.BASE_URL}/signup`, body);
    const { accessToken } = data.data;
    saveSession(accessToken);

    return data;
  }

  async signIn(body: ApiPostSignInRequest): Promise<ApiPostSignInResponse> {
    const { data } = await $api.post<ApiPostSignInResponse>(`${this.BASE_URL}/signin`, body);
    const { accessToken } = data.data;
    saveSession(accessToken);

    return data;
  }

  async refresh(): Promise<{ accessToken: string; expiresIn: number }> {
    // The API returns ResponseMessage<AuthTokensDto>
    const { data } = await $api.get<{
      data: { accessToken: string; expiresIn: number };
    }>(`${this.BASE_URL}/refresh`, { timeout: 5000 });

    const { accessToken, expiresIn } = data.data;
    saveSession(accessToken);

    return { accessToken, expiresIn };
  }

  async logout() {
    try {
      await $api.post(`${this.BASE_URL}/logout`, {});
    } catch (_) {
    } finally {
      removeStorageTokens();
      removeStorageProfile();
      window.dispatchEvent(new Event('gml:logout'));
    }
  }
}

export const authService = new AuthService();
