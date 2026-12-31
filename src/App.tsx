import React from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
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

  return (
    <div className="flex min-h-screen flex-col bg-[#07090f] text-slate-100">
      {!isPlayer && <Navbar />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:slug" element={<CourseDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/checkout/:courseId" element={<CheckoutPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/learn/:courseId" element={<CoursePlayerPage />} />
          <Route path="/certificates/:courseId" element={<CertificatePage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!isPlayer && <Footer />}
      <ToastContainer />
    </div>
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
