"""
Smart Cart Analyzer — Flask Backend
====================================
API endpoint: POST /compare
Input : { "product": "product name" }
Output: comparison data with prices, delivery, ratings
       and recommendation badges (cheapest, fastest, best)

NOTE: Prices & ratings are simulated. To use real data,
      plug in actual scrapers or e-commerce APIs here.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import random
import hashlib
import re

app = Flask(__name__)
CORS(app)   # Allow requests from frontend

# -------------------------------------------------------
# SIMULATED PRICE ENGINE
# Uses product name as a seed so same product always
# gives same prices (deterministic mock data).
# -------------------------------------------------------

PLATFORM_CONFIG = {
    "Amazon": {
        "base_offset":    0,
        "delivery_range": (1, 3),
        "rating_range":   (4.1, 4.9),
    },
    "Flipkart": {
        "base_offset":    -500,
        "delivery_range": (2, 5),
        "rating_range":   (3.9, 4.7),
    },
    "Myntra": {
        "base_offset":    800,
        "delivery_range": (2, 4),
        "rating_range":   (3.8, 4.6),
    },
}

# Rough price tiers based on keywords
CATEGORY_PRICES = {
    "iphone":     95000,
    "macbook":    115000,
    "samsung":    55000,
    "laptop":     65000,
    "headphone":  18000,
    "sony":       22000,
    "watch":       8000,
    "tv":         45000,
    "tablet":     35000,
    "camera":     42000,
    "shoe":        3500,
    "kurta":       1500,
    "shirt":       1200,
    "dress":       2000,
    "bag":         2500,
    "default":    12000,
}


def get_base_price(product: str) -> int:
    """Return a base price depending on product keywords."""
    p = product.lower()
    for keyword, price in CATEGORY_PRICES.items():
        if keyword in p:
            return price
    return CATEGORY_PRICES["default"]


def seed_from_product(product: str) -> int:
    """Create a stable integer seed from a product name."""
    h = hashlib.md5(product.lower().encode()).hexdigest()
    return int(h[:8], 16)


def simulate_prices(product: str) -> dict:
    """
    Generate simulated but deterministic pricing data
    for each platform based on the product name.
    """
    base  = get_base_price(product)
    seed  = seed_from_product(product)
    rng   = random.Random(seed)

    results = {}
    for platform, cfg in PLATFORM_CONFIG.items():
        # Price: base ± random variance + platform offset
        variance = rng.randint(-int(base * 0.12), int(base * 0.12))
        price = max(99, base + variance + cfg["base_offset"])
        # Round to nearest 99 or 00 for realism
        price = round(price / 100) * 100 - 1

        delivery = rng.randint(*cfg["delivery_range"])
        rating   = round(rng.uniform(*cfg["rating_range"]), 1)

        results[platform] = {
            "price":    price,
            "delivery": delivery,
            "rating":   rating,
        }

    return results


def pick_winners(results: dict) -> tuple:
    """Return (cheapest, fastest, best_overall) platform names."""
    cheapest = min(results, key=lambda p: results[p]["price"])
    fastest  = min(results, key=lambda p: results[p]["delivery"])

    # Best = weighted score: 50% price, 30% rating, 20% delivery
    prices    = [v["price"]    for v in results.values()]
    ratings   = [v["rating"]   for v in results.values()]
    deliveries= [v["delivery"] for v in results.values()]

    min_p, max_p = min(prices),     max(prices)
    min_r, max_r = min(ratings),    max(ratings)
    min_d, max_d = min(deliveries), max(deliveries)

    def score(p):
        r = results[p]
        price_score    = 1 - ((r["price"]    - min_p) / (max_p - min_p + 1))
        rating_score   = (r["rating"]   - min_r) / (max_r - min_r + 0.001)
        delivery_score = 1 - ((r["delivery"] - min_d) / (max_d - min_d + 1))
        return 0.5 * price_score + 0.3 * rating_score + 0.2 * delivery_score

    best = max(results, key=score)
    return cheapest, fastest, best


# -------------------------------------------------------
# ROUTES
# -------------------------------------------------------

@app.route("/", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "Smart Cart Analyzer API is running 🛒"})


@app.route("/compare", methods=["POST"])
def compare():
    body = request.get_json(silent=True)

    if not body or "product" not in body:
        return jsonify({"error": "Missing 'product' field in request body"}), 400

    product = str(body["product"]).strip()

    if not product:
        return jsonify({"error": "Product name cannot be empty"}), 400

    if len(product) > 200:
        return jsonify({"error": "Product name too long"}), 400

    # Sanitise
    product = re.sub(r"[^\w\s\-.,()&'/]", "", product)

    results              = simulate_prices(product)
    cheapest, fastest, best = pick_winners(results)

    return jsonify({
        "product":  product,
        "results":  results,
        "cheapest": cheapest,
        "fastest":  fastest,
        "best":     best,
    })


# -------------------------------------------------------
# OPTIONAL: batch compare endpoint
# -------------------------------------------------------
@app.route("/compare/batch", methods=["POST"])
def compare_batch():
    body = request.get_json(silent=True)
    if not body or "products" not in body:
        return jsonify({"error": "Missing 'products' list"}), 400

    products = body["products"]
    if not isinstance(products, list) or len(products) > 10:
        return jsonify({"error": "Provide a list of up to 10 products"}), 400

    batch = []
    for product in products:
        product = str(product).strip()
        results = simulate_prices(product)
        cheapest, fastest, best = pick_winners(results)
        batch.append({
            "product":  product,
            "results":  results,
            "cheapest": cheapest,
            "fastest":  fastest,
            "best":     best,
        })

    return jsonify({"batch": batch})


# -------------------------------------------------------
if __name__ == "__main__":
    print("\n🛒 Smart Cart Analyzer Backend")
    print("================================")
    print("Running at: http://127.0.0.1:5000")
    print("Endpoints:")
    print("  POST /compare        → single product")
    print("  POST /compare/batch  → up to 10 products")
    print("================================\n")
    app.run(debug=True, port=5000)
