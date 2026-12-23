import { useNavigate } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { ApiPostSignInRequest, TPostSignUpRequest } from '@/shared/api/contracts';
import { DASHBOARD_PAGES } from '@/shared/routes';
import { authService, getStorageAccessToken } from '@/shared/services';
import { isAxiosError } from '@/shared/lib/isAxiosError/isAxiosError';

export const useRegistration = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationKey: ['signup'],
    mutationFn: (data: TPostSignUpRequest) => authService.signUp(data),
    onSuccess: async () => {
      toast.success('Успешная регистрация', {
        description: 'Добро пожаловать в платформу',
      });

      const waitForCookie = async (timeoutMs = 1000, stepMs = 50) => {
        const start = Date.now();
        while (!getStorageAccessToken() && Date.now() - start < timeoutMs) {
          await new Promise((r) => setTimeout(r, stepMs));
        }
      };
      await waitForCookie();
      navigate(DASHBOARD_PAGES.PROFILES, { replace: true });
    },
    onError: (error) => {
      isAxiosError({
        toast,
        error,
        customDescription: 'Ошибка сервиса авторизации. Обратитесь к администратору платформы',
      });
    },
  });
};

export const useLogin = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationKey: ['signin'],
    mutationFn: (data: ApiPostSignInRequest) => authService.signIn(data),
    onSuccess: async () => {
      toast.success('Успешная авторизация', {
        description: 'Добро пожаловать в платформу',
      });

      const waitForCookie = async (timeoutMs = 1000, stepMs = 50) => {
        const start = Date.now();
        while (!getStorageAccessToken() && Date.now() - start < timeoutMs) {
          await new Promise((r) => setTimeout(r, stepMs));
        }
      };
      await waitForCookie();
      navigate(DASHBOARD_PAGES.PROFILES, { replace: true });
    },
    onError: (error) => {
      isAxiosError({
        toast,
        error,
        customDescription: 'Ошибка сервиса авторизации. Обратитесь к администратору платформы',
      });
    },
  });
};
