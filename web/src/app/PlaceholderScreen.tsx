import type { ReactNode } from 'react';

/** Stand-in until the real screen ships in plan 1c-B or 1c-C. The shell supplies header, nav and main. */
export default function PlaceholderScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="py-4">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      {children ?? <p className="mt-2 text-muted">This screen is coming soon.</p>}
    </section>
  );
}
