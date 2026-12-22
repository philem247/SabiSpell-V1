import { Navigate, Route, Routes, useParams } from 'react-router';
import { COLLECTIONS } from '../data/collections';
import SettingsScreen from '../screens/SettingsScreen';
import { useProfileStore } from '../store/profileStore';
import PlaceholderScreen from './PlaceholderScreen';
import RequireOnboarded from './RequireOnboarded';
import Shell from './Shell';

function HomeRedirect() {
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  return <Navigate to={hasOnboarded ? '/dashboard' : '/onboarding'} replace />;
}

function PlayScreen() {
  const { collectionId = '' } = useParams();
  if (!Object.hasOwn(COLLECTIONS, collectionId)) return <Navigate to="/collections" replace />;
  return <PlaceholderScreen title="Spelling round" />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<HomeRedirect />} />
        <Route path="/onboarding" element={<PlaceholderScreen title="Welcome to SabiSpell" />} />
        <Route path="/placement" element={<PlaceholderScreen title="Placement test" />} />
        <Route element={<RequireOnboarded />}>
          <Route path="/collections" element={<PlaceholderScreen title="Collections" />} />
          <Route path="/play/:collectionId" element={<PlayScreen />} />
          <Route path="/result" element={<PlaceholderScreen title="Round result" />} />
          <Route path="/dashboard" element={<PlaceholderScreen title="Home" />} />
          <Route path="/profile" element={<PlaceholderScreen title="Profile" />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="/graduation" element={<PlaceholderScreen title="Graduation" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
