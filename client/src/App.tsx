import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { Navbar } from "./components/layout/Navbar";
import { DocsPage } from "./pages/Docs";
import { FpgaPage } from "./pages/Fpga";
import { HomePage } from "./pages/Home";
import { NotFoundPage } from "./pages/NotFound";
import { SimulatorPage } from "./pages/Simulator";

export function App() {
  const { pathname } = useLocation();
  // Braces matter: newer Chrome returns a Promise from scrollTo, and React
  // would treat a returned value as the effect's cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="relative flex min-h-screen flex-col">
      <Navbar />
      {/* Fade between sections; docs topics share one key so the sidebar persists. */}
      <main key={pathname.split("/")[1]} className="animate-fade flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/simulator" element={<SimulatorPage />} />
          <Route path="/fpga" element={<FpgaPage />} />
          <Route path="/docs" element={<Navigate to="/docs/overview" replace />} />
          <Route path="/docs/:section" element={<DocsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
