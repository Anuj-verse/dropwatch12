from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import random
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key')
JWT_ALGORITHM = "HS256"
AFFILIATE_ID = os.environ.get('AMAZON_AFFILIATE_ID', 'dropwatch-21')

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    password_hash: str
    subscription_plan: str = "free"
    track_limit: int = 3
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    subscription_plan: str
    track_limit: int

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    product_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    image: str
    category: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PriceData(BaseModel):
    source: str
    price: float
    url: str
    affiliate_url: str

class ProductWithPrices(BaseModel):
    product_id: str
    name: str
    image: str
    category: str
    prices: List[PriceData]

class PriceHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    product_id: str
    source: str
    price: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TrackedProduct(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    product_id: str
    tracked_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PriceAlert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    product_id: str
    product_name: str
    source: str
    old_price: float
    new_price: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    read: bool = False

class CheckoutRequest(BaseModel):
    plan: str
    origin_url: str

class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    user_id: Optional[str] = None
    amount: float
    currency: str
    payment_status: str
    metadata: Dict
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

MOCK_PRODUCTS = [
    {
        "product_id": "iphone-15-128gb",
        "name": "iPhone 15 128GB",
        "image": "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400",
        "category": "Smartphones",
        "base_prices": {"amazon": 79900, "flipkart": 77999, "croma": 79990}
    },
    {
        "product_id": "samsung-galaxy-s24",
        "name": "Samsung Galaxy S24 Ultra",
        "image": "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400",
        "category": "Smartphones",
        "base_prices": {"amazon": 129999, "flipkart": 128499, "croma": 129990}
    },
    {
        "product_id": "macbook-pro-m3",
        "name": "MacBook Pro M3 14-inch",
        "image": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400",
        "category": "Laptops",
        "base_prices": {"amazon": 169900, "flipkart": 169900, "croma": 169990}
    },
    {
        "product_id": "sony-wh1000xm5",
        "name": "Sony WH-1000XM5 Headphones",
        "image": "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400",
        "category": "Audio",
        "base_prices": {"amazon": 29990, "flipkart": 29499, "croma": 29990}
    },
    {
        "product_id": "nike-air-max",
        "name": "Nike Air Max 270",
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        "category": "Footwear",
        "base_prices": {"amazon": 12995, "flipkart": 12499, "croma": 13499}
    },
    {
        "product_id": "apple-watch-series9",
        "name": "Apple Watch Series 9",
        "image": "https://images.unsplash.com/photo-1719075596884-2020f827a8dd?w=400",
        "category": "Wearables",
        "base_prices": {"amazon": 45900, "flipkart": 45499, "croma": 45900}
    }
]

def get_mock_prices(product_id: str) -> List[PriceData]:
    product = next((p for p in MOCK_PRODUCTS if p["product_id"] == product_id), None)
    if not product:
        return []
    
    prices = []
    for source, base_price in product["base_prices"].items():
        variation = random.randint(-500, 500)
        price = (base_price + variation) / 100
        url = f"https://{source}.in/product/{product_id}"
        if source == "amazon":
            affiliate_url = f"https://amazon.in/dp/{product_id}?tag={AFFILIATE_ID}"
        else:
            affiliate_url = url
        
        prices.append(PriceData(
            source=source.capitalize(),
            price=price,
            url=url,
            affiliate_url=affiliate_url
        ))
    
    return prices

def create_access_token(data: dict, expires_delta: timedelta = timedelta(days=7)):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication")
    
    user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user_doc is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    password_hash = pwd_context.hash(user_data.password)
    user = User(email=user_data.email, password_hash=password_hash)
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"sub": user.id})
    return {"token": token, "user": UserResponse(id=user.id, email=user.email, subscription_plan=user.subscription_plan, track_limit=user.track_limit)}

@api_router.post("/auth/login")
async def login(user_data: UserLogin):
    user_doc = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**user_doc)
    if not pwd_context.verify(user_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user.id})
    return {"token": token, "user": UserResponse(id=user.id, email=user.email, subscription_plan=user.subscription_plan, track_limit=user.track_limit)}

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse(id=current_user.id, email=current_user.email, subscription_plan=current_user.subscription_plan, track_limit=current_user.track_limit)

@api_router.get("/products/search")
async def search_products(q: str = ""):
    if not q:
        results = MOCK_PRODUCTS[:6]
    else:
        results = [p for p in MOCK_PRODUCTS if q.lower() in p["name"].lower()]
    
    products_with_prices = []
    for product in results:
        prices = get_mock_prices(product["product_id"])
        products_with_prices.append(ProductWithPrices(
            product_id=product["product_id"],
            name=product["name"],
            image=product["image"],
            category=product["category"],
            prices=prices
        ))
    
    return products_with_prices

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = next((p for p in MOCK_PRODUCTS if p["product_id"] == product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    prices = get_mock_prices(product_id)
    return ProductWithPrices(
        product_id=product["product_id"],
        name=product["name"],
        image=product["image"],
        category=product["category"],
        prices=prices
    )

@api_router.get("/products/{product_id}/history")
async def get_price_history(product_id: str):
    history = await db.price_history.find({"product_id": product_id}, {"_id": 0}).sort("timestamp", -1).limit(30).to_list(30)
    for item in history:
        if isinstance(item.get('timestamp'), str):
            item['timestamp'] = datetime.fromisoformat(item['timestamp'])
    return history

@api_router.post("/track")
async def track_product(product_id: str, current_user: User = Depends(get_current_user)):
    existing = await db.tracked_products.find_one({"user_id": current_user.id, "product_id": product_id}, {"_id": 0})
    if existing:
        return {"message": "Product already tracked"}
    
    count = await db.tracked_products.count_documents({"user_id": current_user.id})
    if count >= current_user.track_limit:
        raise HTTPException(status_code=403, detail="Track limit reached. Please upgrade your plan.")
    
    tracked = TrackedProduct(user_id=current_user.id, product_id=product_id)
    tracked_dict = tracked.model_dump()
    tracked_dict['tracked_at'] = tracked_dict['tracked_at'].isoformat()
    await db.tracked_products.insert_one(tracked_dict)
    
    product = next((p for p in MOCK_PRODUCTS if p["product_id"] == product_id), None)
    if product:
        prices = get_mock_prices(product_id)
        for price_data in prices:
            history = PriceHistory(product_id=product_id, source=price_data.source, price=price_data.price)
            history_dict = history.model_dump()
            history_dict['timestamp'] = history_dict['timestamp'].isoformat()
            await db.price_history.insert_one(history_dict)
    
    return {"message": "Product tracked successfully"}

@api_router.get("/track/list")
async def list_tracked(current_user: User = Depends(get_current_user)):
    tracked = await db.tracked_products.find({"user_id": current_user.id}, {"_id": 0}).to_list(100)
    
    result = []
    for item in tracked:
        product = next((p for p in MOCK_PRODUCTS if p["product_id"] == item["product_id"]), None)
        if product:
            prices = get_mock_prices(product["product_id"])
            result.append(ProductWithPrices(
                product_id=product["product_id"],
                name=product["name"],
                image=product["image"],
                category=product["category"],
                prices=prices
            ))
    
    return result

@api_router.delete("/track/{product_id}")
async def untrack_product(product_id: str, current_user: User = Depends(get_current_user)):
    result = await db.tracked_products.delete_one({"user_id": current_user.id, "product_id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Tracked product not found")
    return {"message": "Product untracked successfully"}

@api_router.get("/alerts")
async def get_alerts(current_user: User = Depends(get_current_user)):
    alerts = await db.price_alerts.find({"user_id": current_user.id}, {"_id": 0}).sort("created_at", -1).limit(20).to_list(20)
    for alert in alerts:
        if isinstance(alert.get('created_at'), str):
            alert['created_at'] = datetime.fromisoformat(alert['created_at'])
    return alerts

@api_router.post("/alerts/{alert_id}/read")
async def mark_alert_read(alert_id: str, current_user: User = Depends(get_current_user)):
    await db.price_alerts.update_one({"id": alert_id, "user_id": current_user.id}, {"$set": {"read": True}})
    return {"message": "Alert marked as read"}

PLANS = {
    "pro": 9.99
}

@api_router.post("/subscription/create-checkout")
async def create_checkout(request: CheckoutRequest, current_user: User = Depends(get_current_user)):
    if request.plan not in PLANS:
        raise HTTPException(status_code=400, detail="Invalid plan")
    
    amount = PLANS[request.plan]
    success_url = f"{request.origin_url}/subscription/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{request.origin_url}/pricing"
    
    stripe_checkout = StripeCheckout(api_key=os.environ['STRIPE_API_KEY'], webhook_url=f"{request.origin_url}/api/webhook/stripe")
    
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"user_id": current_user.id, "plan": request.plan}
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    transaction = PaymentTransaction(
        session_id=session.session_id,
        user_id=current_user.id,
        amount=amount,
        currency="usd",
        payment_status="pending",
        metadata={"plan": request.plan}
    )
    transaction_dict = transaction.model_dump()
    transaction_dict['created_at'] = transaction_dict['created_at'].isoformat()
    transaction_dict['updated_at'] = transaction_dict['updated_at'].isoformat()
    await db.payment_transactions.insert_one(transaction_dict)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/subscription/status/{session_id}")
async def get_checkout_status(session_id: str, current_user: User = Depends(get_current_user)):
    transaction = await db.payment_transactions.find_one({"session_id": session_id, "user_id": current_user.id}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    if transaction["payment_status"] == "completed":
        return {"status": "completed", "payment_status": "paid"}
    
    stripe_checkout = StripeCheckout(api_key=os.environ['STRIPE_API_KEY'], webhook_url="")
    status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    
    if status.payment_status == "paid" and transaction["payment_status"] != "completed":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"payment_status": "completed", "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        plan = transaction["metadata"].get("plan", "pro")
        track_limit = 50 if plan == "pro" else 3
        await db.users.update_one(
            {"id": current_user.id},
            {"$set": {"subscription_plan": plan, "track_limit": track_limit}}
        )
    
    return {"status": status.status, "payment_status": status.payment_status}

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request, stripe_signature: str = Header(None)):
    body = await request.body()
    stripe_checkout = StripeCheckout(api_key=os.environ['STRIPE_API_KEY'], webhook_url="")
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, stripe_signature)
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
            if transaction and transaction["payment_status"] != "completed":
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"payment_status": "completed", "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
                
                user_id = webhook_response.metadata.get("user_id")
                plan = webhook_response.metadata.get("plan", "pro")
                track_limit = 50 if plan == "pro" else 3
                await db.users.update_one(
                    {"id": user_id},
                    {"$set": {"subscription_plan": plan, "track_limit": track_limit}}
                )
        
        return {"status": "success"}
    except Exception as e:
        logging.error(f"Webhook error: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@api_router.post("/cron/update-prices")
async def update_prices_cron():
    tracked = await db.tracked_products.find({}, {"_id": 0}).to_list(1000)
    product_ids = list(set([t["product_id"] for t in tracked]))
    
    alerts_created = 0
    for product_id in product_ids:
        product = next((p for p in MOCK_PRODUCTS if p["product_id"] == product_id), None)
        if not product:
            continue
        
        prices = get_mock_prices(product_id)
        for price_data in prices:
            latest = await db.price_history.find_one(
                {"product_id": product_id, "source": price_data.source},
                {"_id": 0},
                sort=[("timestamp", -1)]
            )
            
            if latest:
                old_price = latest["price"]
                if price_data.price < old_price:
                    users_tracking = await db.tracked_products.find({"product_id": product_id}, {"_id": 0}).to_list(100)
                    for user_track in users_tracking:
                        alert = PriceAlert(
                            user_id=user_track["user_id"],
                            product_id=product_id,
                            product_name=product["name"],
                            source=price_data.source,
                            old_price=old_price,
                            new_price=price_data.price
                        )
                        alert_dict = alert.model_dump()
                        alert_dict['created_at'] = alert_dict['created_at'].isoformat()
                        await db.price_alerts.insert_one(alert_dict)
                        alerts_created += 1
            
            history = PriceHistory(product_id=product_id, source=price_data.source, price=price_data.price)
            history_dict = history.model_dump()
            history_dict['timestamp'] = history_dict['timestamp'].isoformat()
            await db.price_history.insert_one(history_dict)
    
    return {"message": f"Prices updated, {alerts_created} alerts created"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()