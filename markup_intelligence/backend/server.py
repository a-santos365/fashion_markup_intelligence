from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import httpx
from bs4 import BeautifulSoup
import re
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# --- Pydantic Models ---

class CategoryCreate(BaseModel):
    name: str
    description: str = ""

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class ProductCreate(BaseModel):
    name: str
    category_id: str
    cost_price: float
    fixed_expenses: float = 0
    variable_expenses: float = 0
    markup_percentage: float
    notes: str = ""

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category_id: Optional[str] = None
    cost_price: Optional[float] = None
    fixed_expenses: Optional[float] = None
    variable_expenses: Optional[float] = None
    markup_percentage: Optional[float] = None
    notes: Optional[str] = None

class MarkupCalcRequest(BaseModel):
    cost_price: float
    fixed_expenses: float = 0
    variable_expenses: float = 0
    desired_markup: Optional[float] = None
    desired_margin: Optional[float] = None

class MarketSearchRequest(BaseModel):
    query: str
    category: str = ""

class CompetitorPriceCreate(BaseModel):
    product_name: str
    competitor_name: str
    price: float
    url: str = ""

class AIAnalysisRequest(BaseModel):
    product_name: str
    category: str
    cost_price: float
    fixed_expenses: float = 0
    variable_expenses: float = 0
    competitor_prices: List[float] = []


# --- Helper Functions ---

def calculate_markup(cost_price, fixed_expenses, variable_expenses, markup_pct):
    total_cost = cost_price + fixed_expenses + variable_expenses
    selling_price = total_cost * (1 + markup_pct / 100)
    profit = selling_price - total_cost
    margin = (profit / selling_price) * 100 if selling_price > 0 else 0
    return {
        "total_cost": round(total_cost, 2),
        "selling_price": round(selling_price, 2),
        "profit_per_unit": round(profit, 2),
        "profit_margin": round(margin, 2),
        "markup_percentage": round(markup_pct, 2)
    }


async def scrape_market_prices(query: str):
    results = []
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        async with httpx.AsyncClient(follow_redirects=True) as http_client:
            search_url = f"https://html.duckduckgo.com/html/?q={query}+preço+comprar+roupa+brasil"
            response = await http_client.get(search_url, headers=headers, timeout=15)

            if response.status_code == 200:
                soup = BeautifulSoup(response.text, "lxml")
                for result in soup.select(".result")[:15]:
                    title_el = result.select_one(".result__a")
                    snippet_el = result.select_one(".result__snippet")
                    url_el = result.select_one(".result__url")

                    if snippet_el:
                        text = snippet_el.get_text()
                        price_matches = re.findall(r'R\$\s*[\d.]+,\d{2}', text)
                        if not price_matches:
                            price_matches = re.findall(r'R\$\s*[\d.,]+', text)

                        for price_str in price_matches[:2]:
                            price_clean = price_str.replace('R$', '').strip()
                            price_clean = price_clean.replace('.', '').replace(',', '.')
                            try:
                                price_val = float(price_clean)
                                if 5 < price_val < 10000:
                                    results.append({
                                        "id": str(uuid.uuid4()),
                                        "product_name": title_el.get_text().strip() if title_el else query,
                                        "source": url_el.get_text().strip() if url_el else "Web",
                                        "price": round(price_val, 2),
                                        "url": "",
                                        "search_query": query,
                                        "scraped_at": datetime.now(timezone.utc).isoformat()
                                    })
                            except (ValueError, TypeError):
                                continue
    except Exception as e:
        logger.error(f"Scraping error: {e}")
    return results


# --- Category Routes ---

@api_router.post("/categories")
async def create_category(data: CategoryCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "description": data.description,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.categories.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/categories")
async def list_categories():
    return await db.categories.find({}, {"_id": 0}).to_list(100)

@api_router.put("/categories/{cat_id}")
async def update_category(cat_id: str, data: CategoryUpdate):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(400, "Nenhum dado para atualizar")
    result = await db.categories.update_one({"id": cat_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(404, "Categoria não encontrada")
    return await db.categories.find_one({"id": cat_id}, {"_id": 0})

@api_router.delete("/categories/{cat_id}")
async def delete_category(cat_id: str):
    result = await db.categories.delete_one({"id": cat_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Categoria não encontrada")
    return {"message": "Removida"}


# --- Product Routes ---

@api_router.post("/products")
async def create_product(data: ProductCreate):
    calc = calculate_markup(data.cost_price, data.fixed_expenses, data.variable_expenses, data.markup_percentage)
    cat = await db.categories.find_one({"id": data.category_id}, {"_id": 0})
    category_name = cat["name"] if cat else "Sem categoria"

    doc = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "category_id": data.category_id,
        "category_name": category_name,
        "cost_price": data.cost_price,
        "fixed_expenses": data.fixed_expenses,
        "variable_expenses": data.variable_expenses,
        **calc,
        "notes": data.notes,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    await db.products.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api_router.get("/products")
async def list_products():
    return await db.products.find({}, {"_id": 0}).to_list(500)

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(404, "Produto não encontrado")
    return product

@api_router.put("/products/{product_id}")
async def update_product(product_id: str, data: ProductUpdate):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(400, "Nenhum dado para atualizar")

    existing = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not existing:
        raise HTTPException(404, "Produto não encontrado")

    cost = update_data.get("cost_price", existing["cost_price"])
    fixed = update_data.get("fixed_expenses", existing["fixed_expenses"])
    variable = update_data.get("variable_expenses", existing["variable_expenses"])
    markup = update_data.get("markup_percentage", existing["markup_percentage"])
    calc = calculate_markup(cost, fixed, variable, markup)
    update_data.update(calc)
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()

    if "category_id" in update_data:
        cat = await db.categories.find_one({"id": update_data["category_id"]}, {"_id": 0})
        update_data["category_name"] = cat["name"] if cat else "Sem categoria"

    await db.products.update_one({"id": product_id}, {"$set": update_data})
    return await db.products.find_one({"id": product_id}, {"_id": 0})

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Produto não encontrado")
    return {"message": "Removido"}


# --- Market Research Routes ---

@api_router.post("/market-research/search")
async def search_market(data: MarketSearchRequest):
    results = await scrape_market_prices(data.query)
    for r in results:
        r_copy = {**r}
        await db.market_research.insert_one(r_copy)
    return {"results": results, "count": len(results)}

@api_router.get("/market-research")
async def list_market_research():
    return await db.market_research.find({}, {"_id": 0}).to_list(200)

@api_router.delete("/market-research/{research_id}")
async def delete_research(research_id: str):
    await db.market_research.delete_one({"id": research_id})
    return {"message": "Removido"}

@api_router.delete("/market-research")
async def clear_market_research():
    await db.market_research.delete_many({})
    return {"message": "Todos removidos"}

@api_router.post("/market-research/competitor")
async def add_competitor_price(data: CompetitorPriceCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "product_name": data.product_name,
        "source": data.competitor_name,
        "price": data.price,
        "url": data.url,
        "search_query": data.product_name,
        "scraped_at": datetime.now(timezone.utc).isoformat(),
        "manual": True
    }
    await db.market_research.insert_one(doc)
    doc.pop("_id", None)
    return doc


# --- Markup Calculator Routes ---

@api_router.post("/markup/calculate")
async def calc_markup(data: MarkupCalcRequest):
    total_cost = data.cost_price + data.fixed_expenses + data.variable_expenses

    if data.desired_markup is not None:
        result = calculate_markup(data.cost_price, data.fixed_expenses, data.variable_expenses, data.desired_markup)
    elif data.desired_margin is not None:
        if data.desired_margin >= 100:
            raise HTTPException(400, "Margem não pode ser >= 100%")
        selling_price = total_cost / (1 - data.desired_margin / 100)
        markup_pct = ((selling_price - total_cost) / total_cost) * 100 if total_cost > 0 else 0
        result = calculate_markup(data.cost_price, data.fixed_expenses, data.variable_expenses, markup_pct)
    else:
        raise HTTPException(400, "Forneça desired_margin ou desired_markup")

    scenarios = []
    for pct in [30, 50, 80, 100, 120, 150, 200, 250, 300]:
        scenarios.append(calculate_markup(data.cost_price, data.fixed_expenses, data.variable_expenses, pct))
    result["scenarios"] = scenarios
    return result


# --- AI Analysis Routes ---

@api_router.post("/markup/ai-suggest")
async def ai_markup_suggestion(data: AIAnalysisRequest):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(500, "Chave de API não configurada")

    total_cost = data.cost_price + data.fixed_expenses + data.variable_expenses
    competitor_info = ""
    if data.competitor_prices:
        avg = sum(data.competitor_prices) / len(data.competitor_prices)
        competitor_info = f"\nPreços de concorrentes: {[f'R$ {p:.2f}' for p in data.competitor_prices]}\nPreço médio concorrentes: R$ {avg:.2f}"

    prompt = f"""Analise o seguinte produto de uma loja de roupas no Brasil e sugira o markup ideal:

Produto: {data.product_name}
Categoria: {data.category}
Custo do produto: R$ {data.cost_price:.2f}
Despesas fixas/unidade: R$ {data.fixed_expenses:.2f}
Despesas variáveis/unidade: R$ {data.variable_expenses:.2f}
Custo total: R$ {total_cost:.2f}
{competitor_info}

Forneça:
1. Markup sugerido (%)
2. Preço de venda recomendado (R$)
3. Margem de lucro esperada (%)
4. Justificativa detalhada
5. Faixa de markup recomendada (mínimo e máximo)
6. Dicas para tornar o produto mais competitivo

Responda em português brasileiro de forma estruturada e prática."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"markup-{uuid.uuid4()}",
            system_message="Você é um consultor especializado em precificação e markup para lojas de roupas no Brasil. Forneça análises detalhadas e práticas."
        ).with_model("gemini", "gemini-3-flash-preview")

        response = await chat.send_message(UserMessage(text=prompt))

        analysis_doc = {
            "id": str(uuid.uuid4()),
            "product_name": data.product_name,
            "category": data.category,
            "cost_price": data.cost_price,
            "total_cost": total_cost,
            "analysis_text": response,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.markup_analyses.insert_one(analysis_doc)
        analysis_doc.pop("_id", None)
        return analysis_doc
    except Exception as e:
        logger.error(f"AI analysis error: {e}")
        raise HTTPException(500, f"Erro na análise IA: {str(e)}")


# --- Dashboard Routes ---

@api_router.get("/dashboard/stats")
async def dashboard_stats():
    products = await db.products.find({}, {"_id": 0}).to_list(500)
    categories = await db.categories.find({}, {"_id": 0}).to_list(100)

    total_products = len(products)
    total_categories = len(categories)
    avg_markup = 0
    avg_margin = 0
    total_revenue = 0
    total_profit = 0

    if products:
        avg_markup = round(sum(p.get("markup_percentage", 0) for p in products) / total_products, 1)
        avg_margin = round(sum(p.get("profit_margin", 0) for p in products) / total_products, 1)
        total_revenue = round(sum(p.get("selling_price", 0) for p in products), 2)
        total_profit = round(sum(p.get("profit_per_unit", 0) for p in products), 2)

    cat_map = {}
    for p in products:
        cat_name = p.get("category_name", "Sem categoria")
        if cat_name not in cat_map:
            cat_map[cat_name] = {"name": cat_name, "count": 0, "avg_markup": 0, "_total_markup": 0}
        cat_map[cat_name]["count"] += 1
        cat_map[cat_name]["_total_markup"] += p.get("markup_percentage", 0)

    products_by_category = []
    for cat in cat_map.values():
        cat["avg_markup"] = round(cat["_total_markup"] / cat["count"], 1) if cat["count"] > 0 else 0
        del cat["_total_markup"]
        products_by_category.append(cat)

    recent = sorted(products, key=lambda x: x.get("created_at", ""), reverse=True)[:5]

    return {
        "total_products": total_products,
        "total_categories": total_categories,
        "avg_markup": avg_markup,
        "avg_margin": avg_margin,
        "total_revenue": total_revenue,
        "total_profit": total_profit,
        "products_by_category": products_by_category,
        "recent_products": recent
    }


@api_router.get("/")
async def root():
    return {"message": "Fashion Markup Intelligence API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
