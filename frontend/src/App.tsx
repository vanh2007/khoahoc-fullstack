import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import AuthPage from './features/auth/AuthPage';
import Dashboard from './features/dashboard/Dashboard';
import CoursesPage from './features/courses/CoursesPage';
import CourseCatalog from './features/courses/CourseCatalog';
import CourseDetail from './features/courses/CourseDetail';
import MyCoursesPage from './features/enrollment/MyCoursesPage';
import UsersPage from './features/users/UsersPage';
import PurchaseRequests from './features/purchases/PurchaseRequests';
import LandingPage from './features/landing/LandingPage';
import ContactPage from './features/contact/ContactPage';
import GeminiKeysPage from './features/admin/GeminiKeysPage';
import CategoriesPage from './features/admin/CategoriesPage';
import CourseReviewPage from './features/admin/CourseReviewPage';
import InvoicesPage from './features/admin/InvoicesPage';
import AdminAccountsPage from './features/admin/AdminAccountsPage';
import RevenueStatsPage from './features/admin/RevenueStatsPage';
import ContactsPage from './features/admin/ContactsPage';
import SupportChatPage from './features/chat/SupportChatPage';
import ProfileSettingsPage from './features/profile/ProfileSettingsPage';
import LearningPage from './features/learning/LearningPage';
import QuizPage from './features/quiz/QuizPage';
import InstructorChatPage from './features/chat/InstructorChatPage';
import NotificationsPage from './features/notifications/NotificationsPage';
import InstructorsPage from './features/instructors/InstructorsPage';
import InstructorProfilePage from './features/instructors/InstructorProfilePage';
import MyFavoritesPage from './features/favorites/MyFavoritesPage';
import MainLayout from './components/layout/MainLayout';
import ChatbotWidget from './components/ChatbotWidget';

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? <>{children}</> : <Navigate to="/auth" />;
};

function App() {
  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/courses" element={<CourseCatalog />} />
        <Route path="/course/:id" element={<CourseDetail />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/instructors" element={<InstructorsPage />} />
        <Route path="/instructor/:id" element={<InstructorProfilePage />} />
        <Route path="/favorites" element={<MyFavoritesPage />} />
        <Route path="/auth" element={<AuthPage />} />

        {/* Protected Routes wrapped in MainLayout */}
        <Route element={<PrivateRoute><MainLayout /></PrivateRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/manage-courses" element={<CoursesPage />} />
          <Route path="/my-courses" element={<MyCoursesPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/purchases" element={<PurchaseRequests />} />
          <Route path="/gemini-keys" element={<GeminiKeysPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/course-review" element={<CourseReviewPage />} />
          <Route path="/support-chat" element={<SupportChatPage />} />
          <Route path="/profile" element={<ProfileSettingsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/admin-accounts" element={<AdminAccountsPage />} />
          <Route path="/revenue-stats" element={<RevenueStatsPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>

        {/* Learning page - full screen, no layout */}
        <Route path="/learn/:courseId" element={
          <PrivateRoute><LearningPage /></PrivateRoute>
        } />

        {/* Instructor Chat page */}
        <Route path="/learn/:courseId/chat" element={
          <PrivateRoute><InstructorChatPage /></PrivateRoute>
        } />

        {/* Quiz page */}
        <Route path="/quiz/:quizId" element={
          <PrivateRoute><QuizPage /></PrivateRoute>
        } />
      </Routes>

      {/* Chatbot Widget - visible on all pages */}
      <ChatbotWidget />
    </>
  );
}

export default App;








