import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import AppRoutes from './app/AppRoutes';

// A data router, only so useBlocker can hold Back during a round; AppRoutes still owns the routes.
const router = createBrowserRouter([{ path: '*', element: <AppRoutes /> }]);

export default function App() {
  return <RouterProvider router={router} />;
}
