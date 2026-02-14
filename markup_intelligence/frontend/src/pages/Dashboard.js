import { useEffect, useState } from "react";
import { api, formatBRL } from "../lib/api.js";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui.js";
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from "recharts";
import { Package, TrendingUp, DollarSign, Percent, ArrowUpRight, Loader2, ShoppingTag } from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const res = await api.getStats();
      setStats(res.data);
    } catch (error) {
      console.error("Failed to load dashboard stats", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  const chartData = stats?.products_by_category?.map(c => ({
    name: c.name,
    markup: c.avg_markup,
    count: c.count
  })) || [];

  const StatCard = ({ title, value, icon: Icon, subtext, trend }) => (
    <Card className="glass-card rounded-xl border-white/5 bg-zinc-900/40">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-zinc-400 font-outfit">{title}</CardTitle>
        <div className="h-8 w-8 rounded-md bg-white/5 flex items-center justify-center border border-white/5">
          <Icon className="h-4 w-4 text-indigo-400" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white font-mono tracking-tight">{value}</div>
        {subtext && (
          <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
            {trend === "up" && <ArrowUpRight className="h-3 w-3 text-emerald-500" />}
            {subtext}
          </p>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col gap-1">
        <h1 className="font-outfit text-2xl md:text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-zinc-500 text-sm">Visão geral do seu negócio e inteligência de preço.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Receita Projetada" 
          value={formatBRL(stats?.total_revenue)} 
          icon={DollarSign}
          subtext="Potencial total de vendas"
          trend="up"
        />
        <StatCard 
          title="Lucro Estimado" 
          value={formatBRL(stats?.total_profit)} 
          icon={TrendingUp} 
          subtext={`Margem média: ${stats?.avg_margin}%`}
          trend="up"
        />
        <StatCard 
          title="Markup Médio" 
          value={`${stats?.avg_markup}%`} 
          icon={Percent} 
          subtext="Em todo o catálogo"
        />
        <StatCard 
          title="Total de Produtos" 
          value={stats?.total_products} 
          icon={Package} 
          subtext={`${stats?.total_categories} categorias ativas`}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 glass-card border-white/5 bg-zinc-900/40">
          <CardHeader>
            <CardTitle className="text-white font-outfit">Markup por Categoria</CardTitle>
            <CardDescription className="text-zinc-500">Média de markup aplicada em cada departamento.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis 
                    dataKey="name" 
                    stroke="#52525b" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#52525b" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value}%`} 
                  />
                  <RechartsTooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }}
                  />
                  <Bar dataKey="markup" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#6366f1" : "#818cf8"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3 glass-card border-white/5 bg-zinc-900/40">
          <CardHeader>
            <CardTitle className="text-white font-outfit">Produtos Recentes</CardTitle>
            <CardDescription className="text-zinc-500">Últimos itens adicionados ao catálogo.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-zinc-500 h-8 text-xs uppercase">Produto</TableHead>
                  <TableHead className="text-right text-zinc-500 h-8 text-xs uppercase">Preço</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats?.recent_products?.length > 0 ? (
                  stats.recent_products.map((p) => (
                    <TableRow key={p.id} className="border-white/5 hover:bg-white/5">
                      <TableCell className="py-3">
                        <div className="font-medium text-white">{p.name}</div>
                        <div className="text-xs text-zinc-500 flex items-center gap-1">
                          <ShoppingTag className="h-3 w-3" />
                          {p.category_name}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-zinc-300 py-3">
                        {formatBRL(p.selling_price)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-zinc-500 py-8">
                      Nenhum produto recente.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}