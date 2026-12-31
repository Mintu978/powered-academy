import React from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { PortalLayout } from './components/PortalLayout';
import { ToastContainer } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { LoginPage, SignupPage } from './pages/AuthPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { DashboardPage } from './pages/DashboardPage';
import { CoursePlayerPage } from './pages/CoursePlayerPage';
import { CertificatePage } from './pages/CertificatePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

function LayoutShell() {
  const location = useLocation();
  const isPlayer = location.pathname.startsWith('/learn/');

  if (isPlayer) {
    return (
      <>
        <Routes>
          <Route path="/learn/:courseId" element={<CoursePlayerPage />} />
        </Routes>
        <ToastContainer />
      </>
    );
  }

  return (
    <PortalLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/checkout/:courseId" element={<CheckoutPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/certificates/:courseId" element={<CertificatePage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </PortalLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <LayoutShell />
      </AppProvider>
    </BrowserRouter>
  );
}
