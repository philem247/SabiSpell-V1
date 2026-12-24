import {
  BoltIcon,
  Cancel01Icon,
  Coins01Icon,
  FireIcon,
  GridViewIcon,
  HelpCircleIcon,
  Home01Icon,
  LockIcon,
  Settings01Icon,
  StarIcon,
  Tick02Icon,
  UserIcon,
  VolumeHighIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

// The core package types icons as IconSvgObject; the renderer wants IconSvgElement. Same runtime shape.
const el = (icon: unknown) => icon as IconSvgElement;

export const ICONS = {
  flame: el(FireIcon),
  coin: el(Coins01Icon),
  bolt: el(BoltIcon),
  speaker: el(VolumeHighIcon),
  lock: el(LockIcon),
  help: el(HelpCircleIcon),
  home: el(Home01Icon),
  collections: el(GridViewIcon),
  profile: el(UserIcon),
  settings: el(Settings01Icon),
  close: el(Cancel01Icon),
  cross: el(Cancel01Icon),
  check: el(Tick02Icon),
  star: el(StarIcon),
  // Not in the free set, so drawn here: a tag outline with a cross.
  backspace: el([
    ['path', { d: 'M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z', stroke: 'currentColor', strokeWidth: '1.5', strokeLinejoin: 'round', key: '0' }],
    ['path', { d: 'm11.5 9.5 5 5m0-5-5 5', stroke: 'currentColor', strokeWidth: '1.5', strokeLinecap: 'round', key: '1' }],
  ]),
} as const;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  /** Provide only when the icon carries meaning on its own. */
  label?: string;
}

export default function Icon({ name, size = 24, className, label }: IconProps) {
  return (
    <HugeiconsIcon
      icon={ICONS[name]}
      size={size}
      className={className}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true, focusable: false })}
    />
  );
}
