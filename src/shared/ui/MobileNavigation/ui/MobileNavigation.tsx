import { Link, useLocation } from 'react-router';
import { Menu } from 'lucide-react';

import classes from './styles.module.css';

import { config } from '@/core/configs';
import { cn } from '@/shared/lib/utils';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import { Button } from '@/shared/ui/button';
import { BackendVersion } from '@/shared/ui/BackendVersion';
import { TMenuItem } from '@/shared/types';
import logo from '@/assets/logos/logo.svg';

interface MobileNavigationParams {
  menu: TMenuItem[];
}

export const MobileNavigation = ({ menu }: MobileNavigationParams) => {
  const pathname = useLocation().pathname;

  return (
    <Sheet key={pathname}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="shrink-0 md:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle navigation menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className={classes.sheet}>
        <SheetTitle className="sr-only">Навигация</SheetTitle>
        <nav className={classes.sheet__navigation}>
          <Link to="/" className={classes.sheet__logo}>
            <img src={logo} alt="Gml Frontend" />
            <span className="flex min-w-0 flex-col">
              {config.name}
              <BackendVersion className={classes.version} />
            </span>
          </Link>
          {menu.map(({ icon, path, text }) => (
            <Link
              key={path}
              to={path}
              className={cn(
                classes.sheet__link,
                pathname === path && `${classes['sheet__link-active']} dark:bg-muted`,
              )}
            >
              {icon}
              {text}
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
};
