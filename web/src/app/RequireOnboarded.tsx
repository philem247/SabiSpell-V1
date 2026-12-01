import { Navigate, Outlet } from 'react-router';
import { useProfileStore } from '../store/profileStore';

export default function RequireOnboarded() {
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  return hasOnboarded ? <Outlet /> : <Navigate to="/onboarding" replace />;
}
