import { useEffect } from 'react';
import { RouterProvider, useRoute } from './lib/router';
import { StoreProvider } from './lib/store';
import { PlayerProvider } from './lib/player';
import { trackVisit } from './lib/analytics';
import MusicShell from './music/MusicShell';
import DistShell from './dist/DistShell';
import AdminShell from './admin/AdminShell';

function Switch() {
  const { path } = useRoute();
  useEffect(() => trackVisit(path), [path]);
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminShell />;
  return path === '/distribution' || path.startsWith('/distribution/') ? <DistShell /> : <MusicShell />;
}

export default function App() {
  return (
    <StoreProvider>
      <PlayerProvider>
        <RouterProvider>
          <a className="skip" href="#main">Skip to content</a>
          <Switch />
        </RouterProvider>
      </PlayerProvider>
    </StoreProvider>
  );
}
