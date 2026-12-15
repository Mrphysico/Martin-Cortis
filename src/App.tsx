import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProductsProvider } from "./context/ProductsContext";
import { SettingsProvider } from "./context/SettingsContext";
import { StoreProvider } from "./context/StoreContext";
import { ScrollToTop } from "./components/ScrollToTop";
import { Layout } from "./components/Layout";
import { RequireAdmin, RequireAuth } from "./components/RouteGuards";
import { HomePage } from "./pages/HomePage";
import { CategoryPage } from "./pages/CategoryPage";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";
import { AccountPage } from "./pages/AccountPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ProductsProvider>
          <StoreProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/men" element={<CategoryPage />} />
                  <Route path="/women" element={<CategoryPage />} />
                  <Route path="/accessories" element={<CategoryPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />

                  <Route element={<RequireAuth />}>
                    <Route path="/account" element={<AccountPage />} />
                    <Route path="/account/orders" element={<AccountPage />} />
                    <Route path="/account/profile" element={<AccountPage />} />
                    <Route path="/checkout" element={<Navigate to="/" replace />} />
                  </Route>

                  <Route path="/track" element={<Navigate to="/login" replace />} />

                  <Route element={<RequireAdmin />}>
                    <Route path="/admin/*" element={<AccountPage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </StoreProvider>
        </ProductsProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
