import { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { Sidebar } from "@/components/Sidebar";
import Dashboard from "@/pages/Dashboard";
import Products from "@/pages/Products";
import Calculator from "@/pages/Calculator";
import MarketResearch from "@/pages/MarketResearch";
import Categories from "@/pages/Categories";
import { Menu, X } from "lucide-react";

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#09090b]">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="fixed top-4 left-4 z-[60] md:hidden p-2 rounded-md bg-zinc-900 border border-white/10 text-white"
          data-testid="sidebar-toggle"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className={`${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 transition-transform duration-300 fixed z-50`}>
          <Sidebar onClose={() => setSidebarOpen(false)} />
        </div>

        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <main className="md:ml-64 min-h-screen p-4 pt-16 md:p-6 md:pt-6 lg:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/produtos" element={<Products />} />
            <Route path="/calculadora" element={<Calculator />} />
            <Route path="/pesquisa" element={<MarketResearch />} />
            <Route path="/categorias" element={<Categories />} />
          </Routes>
        </main>

        <Toaster theme="dark" position="top-right" richColors />
      </div>
    </BrowserRouter>
  );
}

export default App;
