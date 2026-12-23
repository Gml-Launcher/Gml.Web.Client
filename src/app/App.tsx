import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';

import { ClientTransition } from './mnt/ClientTransition';
import { restoreSession } from '@/services/api.service';
import { AUTH_PAGES, DASHBOARD_PAGES as dashboard } from '@/shared/routes';
import { config } from '@/core/configs';

const Home = lazy(() => import('./page'));
const SignIn = lazy(() => import('./auth/signin/page'));
const Wait = lazy(() => import('./wait/page'));
const Install = lazy(() => import('./mnt/page'));
const Setup = lazy(() => import('./mnt/setup/page'));
const Restore = lazy(() => import('./mnt/restore/page'));
const Dashboard = lazy(() => import('./dashboard/layout'));
const Profiles = lazy(() => import('./dashboard/profiles/page'));
const Profile = lazy(() => import('@/views/profile').then((m) => ({ default: m.ProfilePage })));
const Players = lazy(() => import('./dashboard/players/page'));
const Integrations = lazy(() => import('./dashboard/integrations/page'));
const Notification = lazy(() => import('./dashboard/notification/page'));
const Sentry = lazy(() => import('./dashboard/sentry/page'));
const Settings = lazy(() => import('./dashboard/settings/page'));

const loading = (
  <div role="status" className="p-6 text-center">
    Загрузка…
  </div>
);

function Session({ required }: { required: boolean }) {
  const [authenticated, setAuthenticated] = useState<boolean>();
  const cache = useQueryClient();
  const location = useLocation();
  const [skipRefresh] = useState(Boolean(location.state?.signedOut));
  useEffect(() => {
    let active = true;
    const expire = () => {
      cache.clear();
      setAuthenticated(false);
    };
    window.addEventListener('gml:logout', expire);
    if (!required && skipRefresh) setAuthenticated(false);
    else
      restoreSession().then((ok) => {
        if (active) setAuthenticated(ok);
      });
    return () => {
      active = false;
      window.removeEventListener('gml:logout', expire);
    };
  }, [cache, required, skipRefresh]);
  if (authenticated === undefined) return loading;
  if (required && !authenticated)
    return <Navigate state={{ signedOut: true }} replace to={AUTH_PAGES.SIGN_IN} />;
  if (!required && authenticated) return <Navigate replace to={dashboard.PROFILES} />;
  return <Outlet />;
}

function page(title: string, content: ReactNode) {
  return (
    <>
      <title>{title}</title>
      {content}
    </>
  );
}

function ProfileRoute() {
  const { name = '' } = useParams();
  return page('Настройка профиля ' + name, <Profile key={name} params={{ name }} />);
}

export function App() {
  return (
    <Suspense fallback={loading}>
      <Routes>
        <Route element={<Session key="public" required={false} />}>
          <Route path="/" element={page(config.name, <Home />)} />
          <Route path={AUTH_PAGES.SIGN_IN} element={page('Авторизация', <SignIn />)} />
        </Route>
        <Route path="/auth/signup" element={<Navigate replace to={AUTH_PAGES.SIGN_IN} />} />
        <Route path="/wait" element={page('Ожидание запуска', <Wait />)} />
        <Route
          path="/mnt"
          element={
            <ClientTransition>
              <Outlet />
            </ClientTransition>
          }
        >
          <Route index element={page('Gml Первый запуск', <Install />)} />
          <Route path="setup" element={page('Gml Настройка', <Setup />)} />
          <Route path="restore" element={page('Восстановление', <Restore />)} />
        </Route>
        <Route element={<Session key="private" required />}>
          <Route
            path={dashboard.HOME}
            element={
              <Dashboard>
                <Outlet />
              </Dashboard>
            }
          >
            <Route index element={<Navigate replace to={dashboard.PROFILES} />} />
            <Route path={dashboard.PROFILES} element={page('Профили', <Profiles />)} />
            <Route path={dashboard.PROFILE + '/:name'} element={<ProfileRoute />} />
            <Route path={dashboard.PLAYERS} element={page('Игроки', <Players />)} />
            <Route path={dashboard.INTEGRATIONS} element={page('Интеграции', <Integrations />)} />
            <Route path={dashboard.NOTIFICATION} element={page('Уведомления', <Notification />)} />
            <Route path={dashboard.SENTRY} element={page('Ошибки', <Sentry />)} />
            <Route path={dashboard.SETTINGS} element={page('Настройки', <Settings />)} />
          </Route>
        </Route>
        <Route
          path="*"
          element={page(
            '404',
            <main className="p-8">
              Страница не найдена.{' '}
              <Link className="underline" to="/">
                На главную
              </Link>
            </main>,
          )}
        />
      </Routes>
    </Suspense>
  );
}
