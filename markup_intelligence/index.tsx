import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Link, Route, Switch, useLocation } from "wouter";
import { Toaster } from "sonner";
import { LayoutDashboard, ShoppingBag, Tags, Search, Menu } from "lucide-react";
import { cn } from "./frontend/src/components/ui.js";

import Dashboard from "./frontend/src/pages/Dashboard.js";
import Products from "./frontend/src/pages/Products.js";
import Categories from "./frontend/src/pages/Categories.js";
import MarketResearch from "./frontend/src/pages/MarketResearch.js";

function Sidebar({ open, setOpen }) {
  const [location] = useLocation();
  
  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/products", label: "Produtos", icon: ShoppingBag },
    { href: "/categories", label: "Categorias", icon: Tags },
    { href: "/research", label: "Pesquisa", icon: Search },
  ];

  const content = (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-white/5">
      <div className="p-6">
        <h1 className="text-xl font-bold font-outfit text-white tracking-tight flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-lg">E</span>
          </div>
          Emergent
        </h1>
      </div>
      <nav className="flex-1 px-4 space-y-1">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          return (
            <Link key={link.href} href={link.href} className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
              isActive 
                ? "bg-indigo-500/10 text-indigo-400" 
                : "text-zinc-400 hover:text-white hover:bg-white/5"
            )} onClick={() => setOpen(false)}>
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/5">
        <div className="text-xs text-zinc-600">v1.0.0 Alpha</div>
      </div>
    </div>
  );

  return (
    <>
      <div className={cn("fixed inset-0 bg-black/80 z-40 lg:hidden transition-opacity", open ? "opacity-100" : "opacity-0 pointer-events-none")} onClick={() => setOpen(false)} />
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-200 bg-zinc-950 lg:translate-x-0 lg:static lg:block",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        {content}
      </div>
    </>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-black text-white font-sans selection:bg-indigo-500/30">
      <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />
      
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="lg:hidden flex items-center justify-between p-4 border-b border-white/5">
          <div className="font-bold font-outfit">Emergent</div>
          <button onClick={() => setSidebarOpen(true)} className="text-zinc-400 hover:text-white">
            <Menu className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/products" component={Products} />
              <Route path="/categories" component={Categories} />
              <Route path="/research" component={MarketResearch} />
              <Route>
                <div className="text-center py-20 text-zinc-500">Página não encontrada</div>
              </Route>
            </Switch>
          </div>
        </div>
      </main>
      <Toaster theme="dark" position="top-right" />
    </div>
  );
}

const root = createRoot(document.getElementById("root"));
root.render(<App />);