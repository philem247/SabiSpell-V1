import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

type CardTag = 'div' | 'section' | 'li' | 'article';

export default function Card({
  as: Tag = 'div',
  className,
  children,
}: {
  as?: CardTag;
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={cx('rounded-lg border border-border bg-surface p-4', className)}>{children}</Tag>;
}
