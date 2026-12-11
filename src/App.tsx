import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { LabProvider } from './context/LabContext';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { IssueEquipmentPage } from './pages/IssueEquipmentPage';
import { PendingReturnsPage } from './pages/PendingReturnsPage';
import { ReturnEquipmentPage } from './pages/ReturnEquipmentPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionHistoryPage } from './pages/TransactionHistoryPage';

export function App() {
  return (
    <LabProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/issue" element={<IssueEquipmentPage />} />
            <Route path="/return" element={<ReturnEquipmentPage />} />
            <Route path="/pending" element={<PendingReturnsPage />} />
            <Route path="/history" element={<TransactionHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LabProvider>
  );
}

export default App;
