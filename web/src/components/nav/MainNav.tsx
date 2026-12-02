import { NavLink } from 'react-router';
import Icon, { type IconName } from '../ui/Icon';

const ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: '/dashboard', label: 'Home', icon: 'home' },
  { to: '/collections', label: 'Collections', icon: 'collections' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
];

/** One nav element: a bottom bar below 1024px, a left rail at 1024px and up. NavLink sets aria-current="page". */
export default function MainNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:left-1/2 md:right-auto md:w-full md:max-w-2xl md:-translate-x-1/2 lg:static lg:w-auto lg:max-w-none lg:translate-x-0 lg:px-0 lg:z-auto lg:col-start-1 lg:row-start-2 lg:border-t-0 lg:border-r lg:bg-transparent lg:pb-0"
    >
      <ul className="flex justify-around lg:flex-col lg:justify-start lg:gap-1 lg:p-3">
        {ITEMS.map((item) => (
          <li key={item.to} className="flex-1 lg:flex-none">
            <NavLink
              to={item.to}
              className="flex min-h-14 min-w-11 flex-col items-center justify-center gap-0.5 text-sm font-bold text-muted aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-700 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-lg lg:px-4"
            >
              <Icon name={item.icon} size={24} />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
