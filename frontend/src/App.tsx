import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import DashboardPage from './pages/DashboardPage';
import FileListPage from './pages/FileListPage';
import FileCreationPage from './pages/FileCreationPage';
import FileDetailPage from './pages/FileDetailPage';
import RegistryMovementPage from './pages/RegistryMovementPage';
import DocumentUploadPage from './pages/DocumentUploadPage';
import DocumentListPage from './pages/DocumentListPage';
import RegistryManagementPage from './pages/RegistryManagementPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminPage from './pages/AdminPage';
import RegistryMovementHistoryPage from './pages/RegistryMovementHistoryPage';
import BookmarksPage from './pages/BookmarksPage';
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/*"
            element={
              <MainLayout>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/files" element={<FileListPage />} />
                  <Route path="/bookmarks" element={<BookmarksPage />} />
                  <Route path="/files/create" element={<FileCreationPage />} />
                  <Route path="/files/:id" element={<FileDetailPage />} />
                  <Route path="/files/:id/documents" element={<DocumentListPage />} />
                  <Route path="/files/:id/documents/upload" element={<DocumentUploadPage />} />
                  <Route path="/registry" element={<RegistryManagementPage />} />
                  <Route path="/registry/:id/move" element={<RegistryMovementPage />} />
                  <Route path="/registry/:id/history" element={<RegistryMovementHistoryPage />} />
                  <Route path="/documents" element={<DocumentListPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="/cases" element={<Navigate to="/files" replace />} />
                  <Route path="/cases/:id" element={<Navigate to="/files/:id" replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </MainLayout>
            }
          />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
