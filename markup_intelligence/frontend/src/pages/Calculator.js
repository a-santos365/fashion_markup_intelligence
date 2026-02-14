import { useState } from "react";
import { api, formatBRL } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calculator as CalcIcon, Sparkles, TrendingUp, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Calculator() {
  const [form, setForm] = useState({ cost_price: "", fixed_expenses: "0", variable_expenses: "0", product_name: "", category: "Roupas" });
  const [markup, setMarkup] = useState(100);
  const [result, setResult] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);

  const handleCalculate = async () => {
    if (!form.cost_price) { toast.error("Informe o custo do produto"); return; }
    setCalculating(true);
    try {
      const res = await api.calculateMarkup({
        cost_price: parseFloat(form.cost_price),
        fixed_expenses: parseFloat(form.fixed_expenses || 0),
        variable_expenses: parseFloat(form.variable_expenses || 0),
        desired_markup: markup,
      });
      setResult(res.data);
    } catch { toast.error("Erro ao calcular"); }
    finally { setCalculating(false); }
  };

  const handleAISuggest = async () => {
    if (!form.cost_price) { toast.error("Informe o custo primeiro"); return; }
    setAiLoading(true);
    try {
      const res = await api.aiSuggest({
        product_name: form.product_name || "Produto de Roupa",
        category: form.category || "Roupas",
        cost_price: parseFloat(form.cost_price),
        fixed_expenses: parseFloat(form.fixed_expenses || 0),
        variable_expenses: parseFloat(form.variable_expenses || 0),
      });
      setAiResult(res.data);
      toast.success("Analise IA concluida");
    } catch { toast.error("Erro na analise IA"); }
    finally { setAiLoading(false); }
  };

  const cost = parseFloat(form.cost_price || 0);
  const fixed = parseFloat(form.fixed_expenses || 0);
  const variable = parseFloat(form.variable_expenses || 0);
  const totalCost = cost + fixed + variable;
  const sellingPrice = totalCost * (1 + markup / 100);
  const profit = sellingPrice - totalCost;
  const margin = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;

  return (
    <div data-testid="calculator-page" className="space-y-6">
      <div>
        <h1 className="font-outfit text-2xl md:text-3xl font-bold text-white">Calculadora de Markup</h1>
        <p className="text-zinc-500 text-sm mt-1">Simule diferentes cenarios de precificacao</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card className="glass-card rounded-xl">
            <CardHeader><CardTitle className="font-outfit text-sm font-semibold text-white flex items-center gap-2"><CalcIcon className="h-4 w-4 text-indigo-400" />Dados do Produto</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-zinc-400 text-sm">Nome (opcional)</Label>
                <Input value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} placeholder="Ex: Vestido Midi" className="bg-zinc-950 border-zinc-800 text-white" data-testid="calc-name" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400 text-sm">Categoria</Label>
                <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Ex: Vestidos" className="bg-zinc-950 border-zinc-800 text-white" data-testid="calc-category" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-300 text-sm font-medium">Custo do Produto (R$) *</Label>
                <Input type="number" step="0.01" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} placeholder="0.00" className="bg-zinc-950 border-zinc-800 text-white font-mono text-lg" data-testid="calc-cost" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-zinc-400 text-sm">Desp. Fixas (R$)</Label>
                  <Input type="number" step="0.01" value={form.fixed_expenses} onChange={(e) => setForm({ ...form, fixed_expenses: e.target.value })} className="bg-zinc-950 border-zinc-800 text-white font-mono" data-testid="calc-fixed" />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-400 text-sm">Desp. Variaveis (R$)</Label>
                  <Input type="number" step="0.01" value={form.variable_expenses} onChange={(e) => setForm({ ...form, variable_expenses: e.target.value })} className="bg-zinc-950 border-zinc-800 text-white font-mono" data-testid="calc-variable" />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <Label className="text-zinc-300 text-sm font-medium">Markup</Label>
                  <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 font-mono text-base px-3">{markup}%</Badge>
                </div>
                <Slider value={[markup]} onValueChange={(v) => setMarkup(v[0])} min={10} max={500} step={5} className="py-2" data-testid="calc-markup-slider" />
                <div className="flex justify-between text-[10px] text-zinc-600"><span>10%</span><span>250%</span><span>500%</span></div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={handleCalculate} disabled={calculating} className="flex-1 bg-white text-black hover:bg-zinc-200 font-medium active:scale-95" data-testid="calc-submit">
                  {calculating ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CalcIcon className="h-4 w-4 mr-2" />Calcular</>}
                </Button>
                <Button onClick={handleAISuggest} disabled={aiLoading} variant="outline" className="border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 active:scale-95" data-testid="calc-ai-btn">
                  {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4 mr-2" />IA</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <Card className="glass-card rounded-xl">
            <CardHeader><CardTitle className="font-outfit text-sm font-semibold text-white">Resultado em Tempo Real</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-950 rounded-lg p-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Custo Total</p>
                  <p className="font-mono text-xl text-white mt-1">{formatBRL(totalCost)}</p>
                </div>
                <div className="bg-zinc-950 rounded-lg p-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Preco de Venda</p>
                  <p className="font-mono text-xl text-white mt-1">{formatBRL(sellingPrice)}</p>
                </div>
                <div className="bg-zinc-950 rounded-lg p-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Lucro/Unidade</p>
                  <p className={`font-mono text-xl mt-1 ${profit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatBRL(profit)}</p>
                </div>
                <div className="bg-zinc-950 rounded-lg p-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Margem de Lucro</p>
                  <p className={`font-mono text-xl mt-1 ${margin >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{margin.toFixed(1)}%</p>
                </div>
              </div>
              {margin < 20 && cost > 0 && (
                <div className="mt-4 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-amber-300 text-xs">Margem abaixo de 20%. Considere aumentar o markup para garantir lucratividade.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {result && (
            <Card className="glass-card rounded-xl animate-fade-in-up">
              <CardHeader><CardTitle className="font-outfit text-sm font-semibold text-white flex items-center gap-2"><TrendingUp className="h-4 w-4 text-indigo-400" />Tabela de Cenarios</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="text-zinc-500 text-xs uppercase">Markup</TableHead>
                      <TableHead className="text-zinc-500 text-xs uppercase text-right">Venda</TableHead>
                      <TableHead className="text-zinc-500 text-xs uppercase text-right">Lucro</TableHead>
                      <TableHead className="text-zinc-500 text-xs uppercase text-right">Margem</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.scenarios.map((s, i) => (
                      <TableRow key={i} className={`border-white/5 transition-colors ${s.markup_percentage === result.markup_percentage ? "bg-indigo-500/10" : "hover:bg-white/[0.03]"}`}>
                        <TableCell className="font-mono text-sm text-indigo-400">{s.markup_percentage}%</TableCell>
                        <TableCell className="text-right font-mono text-sm text-white">{formatBRL(s.selling_price)}</TableCell>
                        <TableCell className={`text-right font-mono text-sm ${s.profit_per_unit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatBRL(s.profit_per_unit)}</TableCell>
                        <TableCell className={`text-right font-mono text-sm ${s.profit_margin >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{s.profit_margin}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {aiResult && (
            <Card className="glass-card rounded-xl animate-fade-in-up border-indigo-500/20">
              <CardHeader>
                <CardTitle className="font-outfit text-sm font-semibold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-400" />Sugestao da IA - {aiResult.product_name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="ai-response text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap" data-testid="ai-analysis-result">{aiResult.analysis_text}</div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
