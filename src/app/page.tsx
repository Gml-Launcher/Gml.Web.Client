import React from 'react';
import { Link } from 'react-router';

import { config } from '@/core/configs';
import logo from '@/assets/logos/logo.svg';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { AUTH_PAGES } from '@/shared/routes';
import { cn } from '@/shared/lib/utils';
import { buttonVariants } from '@/shared/ui/button';

export default function Home() {
  return (
    <>
      <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <a href="#" className="flex items-center gap-2 self-center font-medium">
            <img src={logo} alt="Gml Frontend" className="w-12 sm:w-8" />
            {config.name}
          </a>
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-xl">Добро пожаловать</CardTitle>
              <CardDescription>
                Здесь вы можете настроить, управлять и следить за всеми аспектами вашего проекта.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Link
                to={AUTH_PAGES.SIGN_IN}
                className={cn(buttonVariants({ variant: 'default' }))}
              >
                Продолжить
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
