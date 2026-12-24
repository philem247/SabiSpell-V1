import { useState, type ReactNode } from 'react';
import { createMemoryRouter, type InitialEntry } from 'react-router';
import { RouterProvider } from 'react-router/dom';

type Router = ReturnType<typeof createMemoryRouter>;

/** Test-only MemoryRouter backed by a data router, as in App: useBlocker needs one. Starts on the last entry. */
export function MemoryRouter({
  initialEntries = ['/'],
  onRouter,
  children,
}: {
  initialEntries?: InitialEntry[];
  onRouter?: (router: Router) => void;
  children: ReactNode;
}) {
  const [router] = useState(() => createMemoryRouter([{ path: '*', element: children }], { initialEntries }));
  onRouter?.(router);
  return <RouterProvider router={router} />;
}
