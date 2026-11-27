// src/App.jsx
import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { CartProvider } from "./Context/CartContext";

import Home from "./pages/Home";
import PrivateRoute from "./components/PrivateRoute";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Admin = lazy(() => import("./pages/Admin"));
const AllProducts = lazy(() => import("./pages/admin/AllProducts"));
const CreateProducts = lazy(() => import("./pages/admin/CreateProducts").then(module => ({ default: module.CreateProducts })));
const Promotions = lazy(() => import("./pages/admin/Promotions"));

const App = () => {
  return (
    <Router>
      <Suspense fallback={<p role="status" className="p-6 text-center">Carregando página…</p>}>
        <Routes>
          {/* Rotas públicas */}
          <Route
            path="/"
            element={
              <CartProvider>
                <Home />
              </CartProvider>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Rotas protegidas - painel admin */}
          <Route
            path="/admin"
            element={
              <PrivateRoute>
                <Admin />
              </PrivateRoute>
            }
          >
            {/* Rota padrão do admin */}
            <Route index element={<AllProducts />} />

            {/* Rotas de produtos */}
            <Route path="products" element={<AllProducts />} />
            <Route path="products/create" element={<CreateProducts />} />
            <Route path="promocoes" element={<Promotions />} />
          </Route>

          {/* Fallback - página não encontrada */}
          <Route path="*" element={<h1>Página não encontrada</h1>} />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;
