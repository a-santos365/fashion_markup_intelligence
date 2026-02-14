import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Textarea, Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui.js";
import { Plus, Pencil, Trash2, Tags, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    setLoading(true);
    try { 
      const res = await api.getCategories(); 
      setCategories(res.data); 
    } catch { 
      toast.error("Erro ao carregar categorias");
    } finally {
      setLoading(false);
    }
  };

  const openNew = () => { setForm({ name: "", description: "" }); setEditing(null); setDialogOpen(true); };
  const openEdit = (c) => { setForm({ name: c.name, description: c.description || "" }); setEditing(c); setDialogOpen(true); };

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error("Informe o nome da categoria"); return; }
    setSaving(true);
    try {
      if (editing) { 
        await api.updateCategory(editing.id, form); 
        toast.success("Categoria atualizada"); 
      } else { 
        await api.createCategory(form); 
        toast.success("Categoria criada"); 
      }
      setDialogOpen(false);
      loadCategories();
    } catch { 
      toast.error("Erro ao salvar"); 
    } finally { 
      setSaving(false); 
    }
  };

  const handleDelete = async (id) => {
    try { 
      await api.deleteCategory(id); 
      toast.success("Categoria removida"); 
      loadCategories(); 
    } catch { 
      toast.error("Erro ao remover"); 
    }
  };

  const presets = ["Camisetas", "Calcas", "Vestidos", "Saias", "Blusas", "Jaquetas", "Shorts", "Moda Intima", "Acessorios", "Calcados"];

  const addPreset = async (name) => {
    if (categories.find((c) => c.name.toLowerCase() === name.toLowerCase())) {
      toast.info("Categoria ja existe"); return;
    }
    try { 
      await api.createCategory({ name, description: `Categoria de ${name.toLowerCase()}` }); 
      toast.success(`"${name}" adicionada`); 
      loadCategories(); 
    } catch { 
      toast.error("Erro ao adicionar preset"); 
    }
  };

  return (
    <div data-testid="categories-page" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl md:text-3xl font-bold text-white">Categorias</h1>
          <p className="text-zinc-500 text-sm mt-1">Organize seus produtos por categoria</p>
        </div>
        <Button onClick={openNew} className="bg-white text-black hover:bg-zinc-200 font-medium active:scale-95 transition-all" data-testid="add-category-btn">
          <Plus className="h-4 w-4 mr-2" /> Nova Categoria
        </Button>
      </div>

      <Card className="glass-card rounded-xl">
        <CardHeader>
          <CardTitle className="font-outfit text-sm font-semibold text-white">Categorias Sugeridas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => {
              const exists = categories.find((c) => c.name.toLowerCase() === p.toLowerCase());
              return (
                <button 
                  key={p} 
                  onClick={() => !exists && addPreset(p)} 
                  disabled={!!exists}
                  className={`px-3 py-1.5 text-xs rounded-md border transition-all active:scale-95 
                    ${exists 
                      ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10 cursor-default opacity-50" 
                      : "border-zinc-700 text-zinc-400 hover:border-indigo-500/30 hover:text-indigo-400 hover:bg-indigo-500/10"
                    }`} 
                  data-testid={`preset-${p.toLowerCase()}`}
                >
                  {exists ? "✓" : "+"} {p}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card rounded-xl">
        <CardContent className="p-0">
          {loading ? (
             <div className="p-8 flex justify-center items-center text-zinc-500">
               <Loader2 className="h-6 w-6 animate-spin mr-2" /> Carregando...
             </div>
          ) : categories.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-zinc-500 text-xs uppercase tracking-wider pl-6">Nome</TableHead>
                  <TableHead className="text-zinc-500 text-xs uppercase tracking-wider">Descrição</TableHead>
                  <TableHead className="text-right text-zinc-500 text-xs uppercase tracking-wider pr-6">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.id} className="border-white/5 hover:bg-white/[0.03] transition-colors group">
                    <TableCell className="font-medium text-white pl-6">
                      <div className="flex items-center gap-2">
                        <Tags className="h-4 w-4 text-indigo-500/50" />
                        {c.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-zinc-400 text-sm max-w-md truncate">
                      {c.description || <span className="text-zinc-700 italic">Sem descrição</span>}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button onClick={() => openEdit(c)} variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-white/10">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button onClick={() => handleDelete(c.id)} variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="p-12 text-center text-zinc-500">
              <Tags className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p>Nenhuma categoria cadastrada.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-zinc-950 border-white/10 sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-outfit text-white">{editing ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
            <DialogDescription className="text-zinc-500">Defina os detalhes da categoria para organizar seus produtos.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-zinc-300">Nome</Label>
              <Input 
                id="name" 
                value={form.name} 
                onChange={(e) => setForm({...form, name: e.target.value})} 
                className="bg-zinc-900 border-zinc-800 text-white focus:border-indigo-500/50"
                placeholder="Ex: Calças Jeans"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc" className="text-zinc-300">Descrição</Label>
              <Textarea 
                id="desc" 
                value={form.description} 
                onChange={(e) => setForm({...form, description: e.target.value})} 
                className="bg-zinc-900 border-zinc-800 text-white min-h-[100px] focus:border-indigo-500/50"
                placeholder="Descrição opcional..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="border-zinc-800 text-zinc-400 hover:bg-zinc-900 hover:text-white">Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving} className="bg-white text-black hover:bg-zinc-200">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}