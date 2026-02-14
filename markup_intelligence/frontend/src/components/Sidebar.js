import { NavLink } from "react-router-dom";
import { LayoutDashboard, Package, Calculator, Search, Tags, TrendingUp } from "lucide-react";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/produtos", icon: Package, label: "Produtos" },
  { to: "/calculadora", icon: Calculator, label: "Calculadora" },
  { to: "/pesquisa", icon: Search, label: "Pesquisa de Mercado" },
  { to: "/categorias", icon: Tags, label: "Categorias" },
];

export const Sidebar = ({ onClose }) => (
  <aside className="fixed left-0 top-0 h-full w-64 border-r border-white/10 bg-[#09090b]/95 backdrop-blur-xl flex flex-col">
    <div className="p-6 border-b border-white/10">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-indigo-500/20 flex items-center justify-center">
          <TrendingUp className="h-5 w-5 text-indigo-400" />
        </div>
        <div>
          <h1 className="font-outfit text-lg font-bold text-white tracking-tight">FMI</h1>
          <p className="text-[11px] text-zinc-500 leading-none">Fashion Markup Intel</p>
        </div>
      </div>
    </div>
    <nav className="flex-1 p-3 space-y-1" data-testid="sidebar-nav">
      {navItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          onClick={onClose}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
              isActive
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
            }`
          }
          data-testid={`nav-${to.replace("/", "") || "dashboard"}`}
        >
          <Icon className="h-4 w-4 flex-shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
    <div className="p-4 border-t border-white/10">
      <p className="text-[10px] text-zinc-600 text-center">Markup Intelligence v1.0</p>
    </div>
  </aside>
);
