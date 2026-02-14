import { useEffect, useState } from "react";
import { api, formatBRL } from "../lib/api.js";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge } from "../components/ui.js";
import { Search, Globe, Save, Trash2, ExternalLink, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function MarketResearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);

  useEffect(() => {
    loadSavedResearch();
  }, []);

  const loadSavedResearch = async () => {
    try {
      const res = await api.getResearch();
      setSavedItems(res.data);
    } catch {
      toast.error("Erro ao carregar pesquisas salvas");
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResults([]);
    try {
      const res = await api.searchMarket({ query });
      setResults(res.data.results);
      if (res.data.results.length === 0) {
        toast.info("Nenhum resultado encontrado.");
      } else {
        toast.success(`${res.data.results.length} resultados encontrados.`);
        loadSavedResearch(); // Refresh saved items if search saves automatically (backend logic varies)
      }
    } catch {
      toast.error("Erro na pesquisa de mercado.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteResearch(id);
      setSavedItems(prev => prev.filter(i => i.id !== id));
      toast.success("Item removido.");
    } catch {
      toast.error("Erro ao remover item.");
    }
  };

  const handleClear = async () => {
    if(!window.confirm("Limpar todo o histórico?")) return;
    try {
      await api.clearResearch();
      setSavedItems([]);
      toast.success("Histórico limpo.");
    } catch {
      toast.error("Erro ao limpar.");
    }
  };

  return (
    <div className="space-y-6">
       <div>
        <h1 className="font-outfit text-2xl md:text-3xl font-bold text-white">Pesquisa de Mercado</h1>
        <p className="text-zinc-500 text-sm mt-1">Analise a concorrência e encontre preços de referência na web.</p>
      </div>

      {/* Search Section */}
      <Card className="glass-card rounded-xl border-indigo-500/20">
        <CardContent className="pt-6">
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
              <Input 
                value={query} 
                onChange={(e) => setQuery(e.target.value)} 
                placeholder="Ex: Vestido longo floral viscose" 
                className="pl-10 bg-zinc-950 border-zinc-800 text-white h-10"
              />
            </div>
            <Button type="submit" disabled={loading} className="bg-white text-black hover:bg-zinc-200">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Pesquisar"}
            </Button>
          </form>
          
          <div className="mt-4 flex items-start gap-2 text-xs text-zinc-500 bg-zinc-900/50 p-3 rounded-md">
            <AlertCircle className="h-4 w-4 text-indigo-400 mt-0.5" />
            <p>O sistema busca preços em lojas online populares no Brasil para ajudar a compor sua base de comparação. Os resultados são salvos automaticamente no histórico.</p>
          </div>
        </CardContent>
      </Card>

      {/* Search Results (Live) */}
      {results.length > 0 && (
        <div className="space-y-4 animate-fade-in-up">
          <h2 className="text-lg font-outfit font-semibold text-white">Resultados da Busca</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((item, idx) => (
              <Card key={idx} className="glass-card bg-zinc-900/40 border-white/5 hover:border-indigo-500/30 transition-all">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start gap-2">
                    <Badge variant="outline" className="bg-indigo-500/10 text-indigo-300 border-indigo-500/20 text-[10px] px-2 py-0.5 h-auto">
                      {item.source}
                    </Badge>
                  </div>
                  <CardTitle className="text-sm font-medium text-white line-clamp-2 mt-2 leading-snug">
                    {item.product_name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-zinc-500 uppercase">Preço Encontrado</p>
                      <p className="text-lg font-mono font-bold text-white">{formatBRL(item.price)}</p>
                    </div>
                    {item.url && (
                       <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-white transition-colors">
                         <ExternalLink className="h-4 w-4" />
                       </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Saved History */}
      <Card className="glass-card rounded-xl mt-8">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-outfit text-white text-lg">Histórico de Concorrentes</CardTitle>
            <CardDescription className="text-zinc-500">Dados coletados de pesquisas anteriores.</CardDescription>
          </div>
          {savedItems.length > 0 && (
            <Button variant="ghost" onClick={handleClear} size="sm" className="text-rose-400 hover:bg-rose-500/10 hover:text-rose-300">
              <Trash2 className="h-4 w-4 mr-2" /> Limpar Tudo
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-zinc-500 pl-6">Produto Concorrente</TableHead>
                <TableHead className="text-zinc-500">Fonte</TableHead>
                <TableHead className="text-zinc-500 text-right">Preço</TableHead>
                <TableHead className="text-zinc-500 text-right pr-6">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingSaved ? (
                <TableRow>
                   <TableCell colSpan={4} className="h-24 text-center text-zinc-500">
                     <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                   </TableCell>
                </TableRow>
              ) : savedItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-zinc-500">
                    <Globe className="h-8 w-8 mx-auto mb-2 opacity-20" />
                    Nenhum dado salvo.
                  </TableCell>
                </TableRow>
              ) : (
                savedItems.map((item) => (
                  <TableRow key={item.id} className="border-white/5 hover:bg-white/[0.03]">
                    <TableCell className="font-medium text-white pl-6 max-w-xs truncate" title={item.product_name}>
                      {item.product_name}
                      <div className="text-[10px] text-zinc-600 font-normal mt-0.5">Busca: {item.search_query}</div>
                    </TableCell>
                    <TableCell className="text-zinc-400">{item.source}</TableCell>
                    <TableCell className="text-right font-mono text-emerald-400">{formatBRL(item.price)}</TableCell>
                    <TableCell className="text-right pr-6">
                      <Button onClick={() => handleDelete(item.id)} variant="ghost" size="icon" className="h-7 w-7 text-zinc-500 hover:text-rose-400">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}