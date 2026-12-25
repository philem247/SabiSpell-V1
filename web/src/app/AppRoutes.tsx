import { Link, Navigate, Route, Routes, useParams, useSearchParams } from 'react-router';
import { COLLECTIONS } from '../data/collections';
import OnboardingScreen from '../screens/OnboardingScreen';
import PlacementScreen from '../screens/PlacementScreen';
import ResultScreen from '../screens/ResultScreen';
import RoundScreen from '../screens/RoundScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useProfileStore } from '../store/profileStore';
import type { CollectionId } from '../types';
import PlaceholderScreen from './PlaceholderScreen';
import RequireOnboarded from './RequireOnboarded';
import Shell from './Shell';

function HomeRedirect() {
  const hasOnboarded = useProfileStore((s) => s.hasOnboarded);
  return <Navigate to={hasOnboarded ? '/dashboard' : '/onboarding'} replace />;
}

function PlayScreen() {
  const { collectionId = '' } = useParams();
  const [search] = useSearchParams();
  // The only way into a round, so a held collection cannot be played or charged for.
  if (!Object.hasOwn(COLLECTIONS, collectionId) || COLLECTIONS[collectionId as CollectionId].comingSoon) {
    return <Navigate to="/collections" replace />;
  }
  const practice = search.get('practise') === '1';
  return (
    <RoundScreen
      key={`${collectionId}-${practice}`}
      collection={collectionId as CollectionId}
      practice={practice}
    />
  );
}

/** Bare links so rounds are reachable. Plan 1c-C replaces this with the collection picker. */
function CollectionLinks() {
  return (
    <PlaceholderScreen title="Collections">
      <ul className="mt-3 flex flex-col gap-2">
        {Object.values(COLLECTIONS).map((c) => (
          <li key={c.id}>
            {c.comingSoon ? (
              <>
                <p className="text-lg font-bold text-muted">{`${c.name}: coming soon`}</p>
                <p className="text-base text-muted">We are recording native pronunciations.</p>
              </>
            ) : (
              <Link
                to={`/play/${c.id}`}
                className="inline-flex min-h-11 items-center text-lg font-bold text-brand-700 underline underline-offset-4"
              >
                Play {c.name}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </PlaceholderScreen>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<HomeRedirect />} />
        <Route path="/onboarding" element={<OnboardingScreen />} />
        <Route path="/placement" element={<PlacementScreen />} />
        <Route element={<RequireOnboarded />}>
          <Route path="/collections" element={<CollectionLinks />} />
          <Route path="/play/:collectionId" element={<PlayScreen />} />
          <Route path="/result" element={<ResultScreen />} />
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
