# 🛒 Smart Cart Analyzer

Compare product prices across **Amazon**, **Flipkart**, and **Myntra** — instantly.

---

## 📁 Project Structure

```
smart-cart-analyzer/
├── frontend/
│   ├── index.html      ← Main page
│   ├── style.css       ← All styles (dark + light theme)
│   └── script.js       ← Frontend logic & API calls
└── backend/
    ├── app.py          ← Flask API
    └── requirements.txt
```

---

## 🚀 Setup & Run

### 1. Start the Backend (Flask)

```bash
# Navigate to backend folder
cd smart-cart-analyzer/backend

# (Recommended) Create a virtual environment
python -m venv venv
source venv/bin/activate      # Mac/Linux
venv\Scripts\activate         # Windows

# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

The API will be live at → **http://127.0.0.1:5000**

---

### 2. Open the Frontend

Simply open the file in your browser:

```bash
# Option A: Double-click
open frontend/index.html

# Option B: Use VS Code Live Server extension
# Right-click index.html → Open with Live Server

# Option C: Python quick server
cd frontend
python -m http.server 8080
# Then visit: http://localhost:8080
```

---

## 🔌 API Reference

### `POST /compare`

**Request:**
```json
{
  "product": "iPhone 15 Pro"
}
```

**Response:**
```json
{
  "product": "iPhone 15 Pro",
  "results": {
    "Amazon":   { "price": 134999, "delivery": 2, "rating": 4.7 },
    "Flipkart": { "price": 129999, "delivery": 3, "rating": 4.5 },
    "Myntra":   { "price": 139999, "delivery": 2, "rating": 4.3 }
  },
  "cheapest": "Flipkart",
  "fastest":  "Amazon",
  "best":     "Amazon"
}
```

### `POST /compare/batch`

Compare up to 10 products in one call:

**Request:**
```json
{
  "products": ["iPhone 15", "Sony Headphones", "MacBook Air"]
}
```

---

## ✨ Features

| Feature | Details |
|---|---|
| 🔍 Search | Type any product name |
| 🎙️ Voice Search | Click the mic button (Chrome/Edge) |
| 🌙 Dark / Light Mode | Toggle in the header |
| 💚 Cheapest Badge | Highlights lowest price |
| ⚡ Fastest Badge | Highlights quickest delivery |
| 🏆 Best Overall Badge | Weighted score (price + rating + speed) |
| 📊 Bar Chart | Visual price comparison |
| 🔗 Platform Links | Opens real Amazon / Flipkart / Myntra search |
| 📱 Responsive | Works on mobile & desktop |

---

## 🔧 Customisation

### Use Real Prices
Replace the `simulate_prices()` function in `app.py` with actual scraper or API calls:

```python
def simulate_prices(product):
    # Add your scraping / API logic here
    # e.g. RapidAPI, BeautifulSoup, Selenium
    pass
```

### Change Platforms
Edit `PLATFORMS` in `script.js` and `PLATFORM_CONFIG` in `app.py` to add or remove stores.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Python 3, Flask, Flask-CORS |
| Fonts | Syne + DM Sans (Google Fonts) |
| Styling | CSS Variables, Flexbox, CSS Grid |

---

> ⚠️ **Note:** Prices are simulated for demonstration purposes. Integrate with real APIs for production use.
