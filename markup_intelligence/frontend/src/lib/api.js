const DB_KEYS = {
  CATEGORIES: 'emergent_categories',
  PRODUCTS: 'emergent_products',
  RESEARCH: 'emergent_research'
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const get = (key) => JSON.parse(localStorage.getItem(key) || '[]');
const set = (key, data) => localStorage.setItem(key, JSON.stringify(data));

export const formatBRL = (value) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export const api = {
  getCategories: async () => {
    await delay(300);
    return { data: get(DB_KEYS.CATEGORIES) };
  },
  createCategory: async (data) => {
    await delay(300);
    const list = get(DB_KEYS.CATEGORIES);
    const newItem = { ...data, id: crypto.randomUUID(), created_at: new Date() };
    set(DB_KEYS.CATEGORIES, [...list, newItem]);
    return { data: newItem };
  },
  updateCategory: async (id, data) => {
    await delay(300);
    const list = get(DB_KEYS.CATEGORIES);
    const updated = list.map(i => i.id === id ? { ...i, ...data } : i);
    set(DB_KEYS.CATEGORIES, updated);
    return { data: { id, ...data } };
  },
  deleteCategory: async (id) => {
    await delay(300);
    const list = get(DB_KEYS.CATEGORIES);
    set(DB_KEYS.CATEGORIES, list.filter(i => i.id !== id));
    return { success: true };
  },

  getProducts: async () => {
    await delay(400);
    const products = get(DB_KEYS.PRODUCTS);
    const categories = get(DB_KEYS.CATEGORIES);
    const joined = products.map(p => {
      const cat = categories.find(c => c.id === p.category_id);
      return { ...p, category_name: cat ? cat.name : 'Unknown' };
    });
    return { data: joined };
  },
  createProduct: async (data) => {
    await delay(400);
    const list = get(DB_KEYS.PRODUCTS);
    const total_cost = data.cost_price + data.fixed_expenses + data.variable_expenses;
    const selling_price = total_cost * (1 + data.markup_percentage / 100);
    const profit = selling_price - total_cost;
    
    const newItem = { 
      ...data, 
      id: crypto.randomUUID(), 
      total_cost,
      selling_price,
      profit_per_unit: profit,
      created_at: new Date() 
    };
    set(DB_KEYS.PRODUCTS, [...list, newItem]);
    return { data: newItem };
  },
  updateProduct: async (id, data) => {
    await delay(400);
    const list = get(DB_KEYS.PRODUCTS);
    const total_cost = data.cost_price + data.fixed_expenses + data.variable_expenses;
    const selling_price = total_cost * (1 + data.markup_percentage / 100);
    const profit = selling_price - total_cost;

    const updated = list.map(i => i.id === id ? { ...i, ...data, total_cost, selling_price, profit_per_unit: profit } : i);
    set(DB_KEYS.PRODUCTS, updated);
    return { data: { id, ...data } };
  },
  deleteProduct: async (id) => {
    await delay(300);
    const list = get(DB_KEYS.PRODUCTS);
    set(DB_KEYS.PRODUCTS, list.filter(i => i.id !== id));
    return { success: true };
  },

  getResearch: async () => {
    await delay(300);
    return { data: get(DB_KEYS.RESEARCH) };
  },
  searchMarket: async ({ query }) => {
    await delay(1200); 
    const results = [
      { product_name: `${query} - Mercado Livre`, source: "Mercado Livre", price: Math.random() * 100 + 50, url: "#" },
      { product_name: `${query} - Shopee`, source: "Shopee", price: Math.random() * 80 + 40, url: "#" },
      { product_name: `${query} - Shein`, source: "Shein", price: Math.random() * 70 + 30, url: "#" },
    ];
    const history = get(DB_KEYS.RESEARCH);
    const newItems = results.map(r => ({ ...r, id: crypto.randomUUID(), search_query: query, created_at: new Date() }));
    set(DB_KEYS.RESEARCH, [...newItems, ...history]);
    return { data: { results } };
  },
  deleteResearch: async (id) => {
    const list = get(DB_KEYS.RESEARCH);
    set(DB_KEYS.RESEARCH, list.filter(i => i.id !== id));
    return { success: true };
  },
  clearResearch: async () => {
    set(DB_KEYS.RESEARCH, []);
    return { success: true };
  },

  getStats: async () => {
    await delay(500);
    const products = get(DB_KEYS.PRODUCTS);
    const categories = get(DB_KEYS.CATEGORIES);
    
    const total_products = products.length;
    const total_revenue = products.reduce((acc, p) => acc + (p.selling_price * 10), 0);
    const total_profit = products.reduce((acc, p) => acc + (p.profit_per_unit * 10), 0);
    const avg_markup = products.length ? (products.reduce((acc, p) => acc + p.markup_percentage, 0) / products.length).toFixed(1) : 0;
    const avg_margin = total_revenue ? ((total_profit / total_revenue) * 100).toFixed(1) : 0;

    const catStats = categories.map(c => {
      const catProds = products.filter(p => p.category_id === c.id);
      const avgM = catProds.length ? catProds.reduce((a, p) => a + p.markup_percentage, 0) / catProds.length : 0;
      return { name: c.name, avg_markup: Math.round(avgM), count: catProds.length };
    });

    return {
      data: {
        total_products,
        total_revenue,
        total_profit,
        avg_markup,
        avg_margin,
        total_categories: categories.length,
        products_by_category: catStats,
        recent_products: products.slice(-5).reverse().map(p => {
             const cat = categories.find(c => c.id === p.category_id);
             return { ...p, category_name: cat ? cat.name : 'Unknown' };
        })
      }
    };
  }
};