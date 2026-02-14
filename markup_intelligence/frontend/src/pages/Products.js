import { useEffect, useState } from "react";
import { api, formatBRL } from "../lib/api.js";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge, Textarea } from "../components/ui.js";
import { Plus, Pencil, Trash2, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Form State
  const [form, setForm] = useState({
    name: "",
    category_id: "",
    cost_price: "",
    fixed_expenses: "0",
    variable_expenses: "0",
    markup_percentage: "100",
    notes: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.getProducts(),
        api.getCategories()
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (error) {
      toast.error("Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (product = null) => {
    if (product) {
      setEditing(product);
      setForm({
        name: product.name,
        category_id: product.category_id,
        cost_price: product.cost_price,
        fixed_expenses: product.fixed_expenses,
        variable_expenses: product.variable_expenses,
        markup_percentage: product.markup_percentage,
        notes: product.notes || ""
      });
    } else {
      setEditing(null);
      setForm({
        name: "",
        category_id: categories[0]?.id || "",
        cost_price: "",
        fixed_expenses: "0",
        variable_expenses: "0",
        markup_percentage: "100",
        notes: ""
      });
    }
    setDialogOpen(true);
  };

  const calculatePreview = () => {
    const cost = parseFloat(form.cost_price) || 0;
    const fixed = parseFloat(form.fixed_expenses) || 0;
    const variable = parseFloat(form.variable_expenses) || 0;
    const markup = parseFloat(form.markup_percentage) || 0;
    
    const totalCost = cost + fixed + variable;
    const selling = totalCost * (1 + markup / 100);
    const profit = selling - totalCost;
    
    return { selling, profit };
  };

  const handleSubmit = async () => {
    if (!form.name || !form.category_id || !form.cost_price) {
      toast.error("Preencha os campos obrigatórios (*)");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      cost_price: parseFloat(form.cost_price),
      fixed_expenses: parseFloat(form.fixed_expenses),
      variable_expenses: parseFloat(form.variable_expenses),
      markup_percentage: parseFloat(form.markup_percentage)
    };

    try {
      if (editing) {
        await api.updateProduct(editing.id, payload);
        toast.success("Produto atualizado!");
      } else {
        await api.createProduct(payload);
        toast.success("Produto criado!");
      }
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      toast.error("Erro ao salvar produto.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if(!window.confirm("Tem certeza que deseja excluir?")) return;
    try {
      await api.deleteProduct(id);
      toast.success("Produto excluído.");
      fetchData();
    } catch {
      toast.error("Erro ao excluir.");
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.category_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const preview = calculatePreview();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-outfit text-2xl md:text-3xl font-bold text-white">Produtos</h1>
          <p className="text-zinc-500 text-sm mt-1">Gerencie seu inventário e precificação.</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="bg-white text-black hover:bg-zinc-200">
          <Plus className="h-4 w-4 mr-2" /> Novo Produto
        </Button>
      </div>

      <Card className="glass-card rounded-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 bg-zinc-950/50 p-2 rounded-md border border-zinc-800 w-full md:w-80">
            <Search className="h-4 w-4 text-zinc-500" />
            <Input 
              placeholder="Buscar produtos..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-none bg-transparent h-auto p-0 focus-visible:ring-0 text-white placeholder:text-zinc-600"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-md border border-white/5 overflow-hidden">
            <Table>
              <TableHeader className="bg-zinc-900/50">
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-zinc-500 pl-6">Nome</TableHead>
                  <TableHead className="text-zinc-500">Categoria</TableHead>
                  <TableHead className="text-zinc-500 text-right">Custo</TableHead>
                  <TableHead className="text-zinc-500 text-right">Markup</TableHead>
                  <TableHead className="text-zinc-500 text-right">Preço Venda</TableHead>
                  <TableHead className="text-zinc-500 text-right">Lucro</TableHead>
                  <TableHead className="text-zinc-500 text-right pr-6">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                   <TableRow>
                     <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
                       <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" /> Carregando...
                     </TableCell>
                   </TableRow>
                ) : filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
                      Nenhum produto encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProducts.map((p) => (
                    <TableRow key={p.id} className="border-white/5 hover:bg-white/[0.03] transition-colors group">
                      <TableCell className="font-medium text-white pl-6">{p.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-zinc-900 border-zinc-700 text-zinc-400 font-normal">
                          {p.category_name}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-zinc-400">{formatBRL(p.total_cost)}</TableCell>
                      <TableCell className="text-right font-mono text-indigo-400">{p.markup_percentage}%</TableCell>
                      <TableCell className="text-right font-mono text-white font-medium">{formatBRL(p.selling_price)}</TableCell>
                      <TableCell className={`text-right font-mono font-medium ${p.profit_per_unit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                        {formatBRL(p.profit_per_unit)}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button onClick={() => handleOpenDialog(p)} variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-white">
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button onClick={() => handleDelete(p.id)} variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-rose-400">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-zinc-950 border-white/10 sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="font-outfit text-white">{editing ? "Editar Produto" : "Novo Produto"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-zinc-400">Nome *</Label>
                <Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="bg-zinc-900 border-zinc-800 text-white" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Categoria *</Label>
                <Select value={form.category_id} onValueChange={v => setForm({...form, category_id: v})}>
                  <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                    {categories.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-zinc-400">Custo (R$) *</Label>
                <Input type="number" step="0.01" value={form.cost_price} onChange={e => setForm({...form, cost_price: e.target.value})} className="bg-zinc-900 border-zinc-800 text-white font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Fixos (R$)</Label>
                <Input type="number" step="0.01" value={form.fixed_expenses} onChange={e => setForm({...form, fixed_expenses: e.target.value})} className="bg-zinc-900 border-zinc-800 text-white font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400">Variáveis (R$)</Label>
                <Input type="number" step="0.01" value={form.variable_expenses} onChange={e => setForm({...form, variable_expenses: e.target.value})} className="bg-zinc-900 border-zinc-800 text-white font-mono" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label className="text-zinc-400">Markup Desejado (%)</Label>
                <span className="text-indigo-400 font-mono text-xs">{form.markup_percentage}%</span>
              </div>
              <Input type="range" min="0" max="500" step="5" value={form.markup_percentage} onChange={e => setForm({...form, markup_percentage: e.target.value})} className="accent-indigo-500" />
            </div>

            <div className="bg-zinc-900/50 p-4 rounded-lg border border-white/5 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Preço de Venda Estimado:</span>
                <span className="text-white font-mono font-bold">{formatBRL(preview.selling)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Lucro Estimado:</span>
                <span className={`font-mono font-bold ${preview.profit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {formatBRL(preview.profit)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-zinc-400">Notas</Label>
              <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="bg-zinc-900 border-zinc-800 text-white" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="border-zinc-800 text-zinc-400 hover:bg-zinc-900 hover:text-white">Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving} className="bg-white text-black hover:bg-zinc-200">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar Produto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}