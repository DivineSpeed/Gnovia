import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Center, Loader } from '@mantine/core';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';

// Lazy-loaded pages
const HomePage = lazy(() => import('./pages/Home'));
const ExplorePage = lazy(() => import('./pages/Explore'));
const DestinationPage = lazy(() => import('./pages/Destination'));
const TripsPage = lazy(() => import('./pages/Trips'));
const TripDetailPage = lazy(() => import('./pages/TripDetail'));
const SuggestPage = lazy(() => import('./pages/Suggest'));
const ProfilePage = lazy(() => import('./pages/Profile'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));

function PageLoader() {
  return (
    <Center h="60vh">
      <Loader size="lg" color="brand" />
    </Center>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/destination/:id" element={<DestinationPage />} />

        {/* Protected routes */}
        <Route path="/trips" element={<ProtectedRoute><TripsPage /></ProtectedRoute>} />
        <Route path="/trip/:id" element={<ProtectedRoute><TripDetailPage /></ProtectedRoute>} />
        <Route path="/suggest" element={<ProtectedRoute><SuggestPage /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

        {/* Admin routes */}
        <Route path="/admin" element={<ProtectedRoute><AdminRoute><AdminDashboard /></AdminRoute></ProtectedRoute>} />
      </Routes>
    </Suspense>
  );
}
