import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { GuestRoute } from '@/components/GuestRoute'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthProvider } from '@/context/AuthContext'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AccountDetailPage } from '@/pages/AccountDetailPage'
import { AccountFormPage } from '@/pages/AccountFormPage'
import { AccountsPage } from '@/pages/AccountsPage'
import { BudgetsPage } from '@/pages/BudgetsPage'
import { CategoriesPage } from '@/pages/CategoriesPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { SavingsGoalDetailPage } from '@/pages/SavingsGoalDetailPage'
import { SavingsGoalsPage } from '@/pages/SavingsGoalsPage'
import { TransactionDetailPage } from '@/pages/TransactionDetailPage'
import { TransactionFormPage } from '@/pages/TransactionFormPage'
import { TransactionsPage } from '@/pages/TransactionsPage'
import { TransferDetailPage } from '@/pages/TransferDetailPage'
import { TransferFormPage } from '@/pages/TransferFormPage'
import { TransfersPage } from '@/pages/TransfersPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/accounts" element={<AccountsPage />} />
              <Route path="/accounts/new" element={<AccountFormPage />} />
              <Route path="/accounts/:id" element={<AccountDetailPage />} />
              <Route path="/accounts/:id/edit" element={<AccountFormPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/budgets" element={<BudgetsPage />} />
              <Route path="/savings" element={<SavingsGoalsPage />} />
              <Route path="/savings/:id" element={<SavingsGoalDetailPage />} />
              <Route path="/transfers" element={<TransfersPage />} />
              <Route path="/transfers/new" element={<TransferFormPage />} />
              <Route path="/transfers/:id" element={<TransferDetailPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/transactions/new" element={<TransactionFormPage />} />
              <Route path="/transactions/:id" element={<TransactionDetailPage />} />
              <Route path="/transactions/:id/edit" element={<TransactionFormPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
