"""
Flask API Backend for BVMT Market Dashboard
Provides REST endpoints for market data
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_caching import Cache
from bvmt_scraper import BVMTScraper
import json
from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
import os
import yaml
from collections import defaultdict
import threading

# Avoid OpenMP duplicate library error on Windows
os.environ['KMP_DUPLICATE_LIB_OK'] = 'TRUE'

# Sentiment imports
from sentiment.scrapers import SentimentScrapers
from sentiment.engine import predict_sentiment
from sentiment.utils import extract_tickers

# Prediction imports
# Prediction imports
from prediction.model import LSTMPipeline

# Chat Engine
from chat_engine import ChatEngine

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend access

# Configure caching
cache = Cache(app, config={
    'CACHE_TYPE': 'simple',
    'CACHE_DEFAULT_TIMEOUT': 300  # 5 minutes
})

# Data storage
DATA_DIR = 'data'
os.makedirs(DATA_DIR, exist_ok=True)

# Initialize scraper
scraper = BVMTScraper(language='en-gb')

# Initialize Chat Engine
print("Initializing Chat Engine...")
chat_engine = ChatEngine()

# Background scheduler for periodic updates
scheduler = BackgroundScheduler()


def update_market_data():
    """Background task to update market data periodically"""
    try:
        print(f"[{datetime.now()}] Updating market data...")
        
        # Fetch and save market overview
        market_data = scraper.get_market_overview()
        if market_data:
            with open(f'{DATA_DIR}/market_overview.json', 'w') as f:
                json.dump(market_data, f)
        
        # Fetch and save companies list (less frequent updates)
        companies = scraper.get_listed_companies()
        if companies:
            with open(f'{DATA_DIR}/companies.json', 'w') as f:
                json.dump({'companies': companies, 'updated': datetime.now().isoformat()}, f)
        
        # Fetch and save news
        news = scraper.get_latest_news(limit=20)
        if news:
            with open(f'{DATA_DIR}/news.json', 'w') as f:
                json.dump({'news': news, 'updated': datetime.now().isoformat()}, f)
        
        # Update Sentiment Data
        update_sentiment_data()
        
        print(f"[{datetime.now()}] Market data and sentiment updated successfully")
        
    except Exception as e:
        print(f"Error updating market data: {e}")


def update_sentiment_data():
    """Background task to fetch news and calculate sentiment"""
    try:
        print(f"[{datetime.now()}] Updating sentiment data...")
        
        # Load ticker config
        with open("sentiment/config.yaml", "r") as f:
            tickers_dict = yaml.safe_load(f)["tickers"]

        articles = []
        articles += SentimentScrapers.fetch_ilboursa_articles()
        articles += SentimentScrapers.fetch_tustex_articles()
        articles += SentimentScrapers.fetch_bvmt_articles()

        agg = defaultdict(lambda: {
            "sum": 0.0,
            "count": 0,
            "counts": {"positive": 0, "neutral": 0, "negative": 0},
            "articles": []
        })

        for a in articles:
            lang = detect_lang(a["title"])
            if lang not in ("fr", "ar"):
                continue

            tickers = extract_tickers(a["title"], a["text"], tickers_dict)
            if not tickers:
                continue

            label, score = predict_sentiment(a["title"], a["text"])
            
            # Simple scoring: positive = score, negative = -score, neutral = 0
            signed_score = score if label == "positive" else -score if label == "negative" else 0.0

            for t in tickers:
                agg[t]["sum"] += signed_score
                agg[t]["count"] += 1
                agg[t]["counts"][label] += 1
                agg[t]["articles"].append({
                    "title": a["title"],
                    "source": a["source"],
                    "url": a["url"],
                    "label": label,
                    "score": score,
                    "date": a["published_at"]
                })

        sentiment_results = {}
        for ticker, v in agg.items():
            mean = v["sum"] / max(v["count"], 1)
            final_label = "positive" if mean > 0.05 else "negative" if mean < -0.05 else "neutral"

            sentiment_results[ticker] = {
                "ticker": ticker,
                "sentiment_score": round(mean, 4),
                "label": final_label,
                "counts": v["counts"],
                "articles": v["articles"][:5], # Keep top 5 latest
                "updated_at": datetime.now().isoformat()
            }

        with open(f'{DATA_DIR}/sentiment.json', 'w', encoding='utf-8') as f:
            json.dump(sentiment_results, f, ensure_ascii=False, indent=2)
            
        print(f"[{datetime.now()}] Sentiment data updated successfully")

    except Exception as e:
        print(f"Error updating sentiment data: {e}")


def update_all_predictions():
    """Background task to pre-calculate 5-day forecasts for all stocks"""
    print("Starting global prediction update...")
    try:
        results = {}
        # List all history files
        for filename in os.listdir(DATA_DIR):
            if filename.startswith('history_') and filename.endswith('.json'):
                symbol = filename.replace('history_', '').replace('.json', '')
                filepath = os.path.join(DATA_DIR, filename)
                
                try:
                    with open(filepath, 'r') as f:
                        history_data = json.load(f)
                    
                    if len(history_data) >= 35:
                        prices = [item['close'] for item in history_data[:100]]
                        prices.reverse()
                        
                        pipeline = LSTMPipeline(symbol)
                        predictions = pipeline.predict(prices)
                        
                        if predictions:
                            last_price = prices[-1]
                            target_price = predictions[-1]
                            change_pct = ((target_price - last_price) / last_price) * 100
                            
                            results[symbol] = {
                                'symbol': symbol,
                                'last_price': last_price,
                                'target_price': target_price,
                                'change_pct': round(change_pct, 2),
                                'predictions': predictions,
                                'updated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                            }
                except Exception as e:
                    print(f"Error predicting for {symbol}: {e}")
                    continue
        
        # Save global predictions
        with open(os.path.join(DATA_DIR, 'all_predictions.json'), 'w') as f:
            json.dump(results, f)
            
        print(f"Global predictions updated for {len(results)} stocks.")
    except Exception as e:
        print(f"Error in update_all_predictions: {e}")


# API Routes

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/api/market/overview', methods=['GET'])
@cache.cached(timeout=300)
def get_market_overview():
    """Get current market overview including indices and top movers"""
    try:
        # Try to load from file first
        try:
            with open(f'{DATA_DIR}/market_overview.json', 'r') as f:
                data = json.load(f)
                return jsonify(data)
        except FileNotFoundError:
            pass
        
        # If no cached file, fetch fresh data
        market_data = scraper.get_market_overview()
        if market_data:
            with open(f'{DATA_DIR}/market_overview.json', 'w') as f:
                json.dump(market_data, f)
            return jsonify(market_data)
        else:
            return jsonify({'error': 'Unable to fetch market data'}), 500
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/companies', methods=['GET'])
@cache.cached(timeout=3600)  # Cache for 1 hour
def get_companies():
    """Get list of all listed companies"""
    try:
        # Try to load from file
        try:
            with open(f'{DATA_DIR}/companies.json', 'r') as f:
                data = json.load(f)
                return jsonify(data)
        except FileNotFoundError:
            pass
        
        # Fetch fresh data
        companies = scraper.get_listed_companies()
        if companies:
            data = {
                'companies': companies,
                'updated': datetime.now().isoformat(),
                'count': len(companies)
            }
            with open(f'{DATA_DIR}/companies.json', 'w') as f:
                json.dump(data, f)
            return jsonify(data)
        else:
            return jsonify({'error': 'Unable to fetch companies'}), 500
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/stock/<symbol>', methods=['GET'])
def get_stock_quote(symbol):
    """Get quote for a specific stock"""
    try:
        quote = scraper.get_stock_quote(symbol.upper())
        if quote:
            return jsonify(quote)
        else:
            return jsonify({'error': f'Stock {symbol} not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/stock/<symbol>/historical', methods=['GET'])
@cache.cached(timeout=3600, query_string=True) # Cache for 1 hour, considering query params
def get_stock_historical(symbol):
    """Get historical data for a stock"""
    try:
        from_date = request.args.get('from')
        to_date = request.args.get('to')
        
        historical = scraper.get_historical_data(symbol.upper(), from_date, to_date)
        if historical:
            return jsonify({
                'symbol': symbol.upper(),
                'data': historical,
                'count': len(historical)
            })
        else:
            return jsonify({'error': f'No historical data for {symbol}'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/index/<index_name>', methods=['GET'])
def get_index(index_name):
    """Get data for a specific index"""
    try:
        index_data = scraper.get_index_data(index_name.upper())
        if index_data:
            return jsonify(index_data)
        else:
            return jsonify({'error': f'Index {index_name} not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/news', methods=['GET'])
@cache.cached(timeout=600)  # Cache for 10 minutes
def get_news():
    """Get latest market news"""
    try:
        limit = request.args.get('limit', default=10, type=int)
        
        # Try to load from file
        try:
            with open(f'{DATA_DIR}/news.json', 'r') as f:
                data = json.load(f)
                # Return only requested number of items
                data['news'] = data['news'][:limit]
                return jsonify(data)
        except FileNotFoundError:
            pass
        
        # Fetch fresh data
        news = scraper.get_latest_news(limit=limit)
        if news:
            data = {
                'news': news,
                'updated': datetime.now().isoformat()
            }
            with open(f'{DATA_DIR}/news.json', 'w') as f:
                json.dump(data, f)
            return jsonify(data)
        else:
            return jsonify({'error': 'Unable to fetch news'}), 500
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/search', methods=['GET'])
def search_stocks():
    """Search for stocks by name or symbol"""
    try:
        query = request.args.get('q', '').lower()
        if not query:
            return jsonify({'error': 'Query parameter required'}), 400
        
        # Load companies from file
        with open(f'{DATA_DIR}/companies.json', 'r') as f:
            data = json.load(f)
            companies = data.get('companies', [])
        
        # Filter companies by query
        results = [
            company for company in companies
            if query in company.get('symbol', '').lower() or 
               query in company.get('name', '').lower()
        ]
        
        return jsonify({
            'query': query,
            'results': results,
            'count': len(results)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/sectors', methods=['GET'])
def get_sectors():
    """Get list of sectors with stock counts"""
    try:
        with open(f'{DATA_DIR}/companies.json', 'r') as f:
            data = json.load(f)
            companies = data.get('companies', [])
        
        # Count stocks by sector
        sectors = {}
        for company in companies:
            sector = company.get('sector', 'Unknown')
            sectors[sector] = sectors.get(sector, 0) + 1
        
        sector_list = [
            {'name': sector, 'count': count}
            for sector, count in sectors.items()
        ]
        
        return jsonify({
            'sectors': sorted(sector_list, key=lambda x: x['count'], reverse=True),
            'total_sectors': len(sector_list)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/stock/<symbol>/predict', methods=['GET'])
def predict_stock_price(symbol):
    try:
        symbol = symbol.upper()
        # Ensure we have enough history for training (last 100 days)
        filepath = f'{DATA_DIR}/history_{symbol}.json'
        
        history_data = None
        if os.path.exists(filepath):
            with open(filepath, 'r') as f:
                history_data = json.load(f)
                
        # If no local data or stale (older than 1 day), fetch fresh
        stale = False
        if history_data:
            last_entry = history_data[0]
            last_date = datetime.strptime(last_entry['date'], '%Y-%m-%d')
            if (datetime.now() - last_date).days > 1:
                stale = True
                
        if not history_data or stale:
            print(f"[Prediction] Fetching fresh history for {symbol}...")
            # Request 150 days to ensure we have plenty for training
            from_date = (datetime.now() - timedelta(days=150)).strftime('%d-%m-%Y')
            history_data = scraper.get_historical_data(symbol, start_date=from_date)
            if history_data:
                with open(filepath, 'w') as f:
                    json.dump(history_data, f)
            else:
                return jsonify({'error': f'Failed to fetch historical data for {symbol}'}), 404
        
        # Take last 100 entries for better model context/training
        prices = [item['close'] for item in history_data[:100]]
        prices.reverse() # Back to chronological order
        
        if len(prices) < 35: # Min 30 for seq_len + 5 for training
            return jsonify({'error': f'Not enough historical data (35 days required, got {len(prices)})'}), 400
        
        pipeline = LSTMPipeline(symbol)
        predictions = pipeline.predict(prices)
        
        # Generate future dates
        last_date_str = history_data[0]['date']
        last_date = datetime.strptime(last_date_str, '%Y-%m-%d')
        future_dates = []
        for i in range(1, 6):
            next_date = last_date + timedelta(days=i)
            future_dates.append(next_date.strftime('%Y-%m-%d'))
        
        results = []
        for date, price in zip(future_dates, predictions):
            results.append({'date': date, 'close': price, 'predicted': True})
            
        return jsonify({
            'symbol': symbol,
            'last_price': prices[-1],
            'predictions': results
        })
            
    except Exception as e:
        print(f"[Prediction Error] {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/predictions/all', methods=['GET'])
def get_all_predictions():
    """Get summarized predictions for all stocks"""
    try:
        filepath = os.path.join(DATA_DIR, 'all_predictions.json')
        if not os.path.exists(filepath):
            # If file doesn't exist, trigger update in background but return 404 for now
            # or we could wait. Let's return what we have.
            return jsonify({'error': 'Predictions not ready yet. Please try again in a few minutes.'}), 404
            
        with open(filepath, 'r') as f:
            data = json.load(f)
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/sentiment/market', methods=['GET'])
@cache.cached(timeout=600)
def get_market_sentiment():
    """Get summarized sentiment for all stocks"""
    try:
        with open(f'{DATA_DIR}/sentiment.json', 'r') as f:
            data = json.load(f)
            return jsonify(data)
    except FileNotFoundError:
        return jsonify({'error': 'Sentiment data not available'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/sentiment/stock/<symbol>', methods=['GET'])
def get_stock_sentiment(symbol):
    """Get sentiment for a specific stock"""
    try:
        with open(f'{DATA_DIR}/sentiment.json', 'r') as f:
            data = json.load(f)
            symbol = symbol.upper()
            if symbol in data:
                return jsonify(data[symbol])
            else:
                return jsonify({'error': f'No sentiment data for {symbol}'}), 404
    except FileNotFoundError:
        return jsonify({'error': 'Sentiment data not available'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/refresh', methods=['POST'])
def force_refresh():
    """Force refresh of market data (admin endpoint)"""
    try:
        update_market_data()
        cache.clear()
        return jsonify({
            'status': 'success',
            'message': 'Market data refreshed successfully',
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/chat', methods=['POST'])
def chat():
    """Chat with the RAG expert"""
    try:
        data = request.get_json()
        if not data or 'query' not in data:
            return jsonify({'error': 'Query parameter required'}), 400
        
        query = data.get('query')
        response = chat_engine.ask(query)
        
        return jsonify({
            'query': query,
            'response': response,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        print(f"Chat API Error: {e}")
        return jsonify({'error': str(e)}), 500



# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500


# Initialize and start scheduler
def init_scheduler():
    """Initialize background scheduler for data updates"""
    # Update market data every hour
    scheduler.add_job(func=update_market_data, trigger="interval", hours=1)
    # Update sentiment every 6 hours
    scheduler.add_job(func=update_sentiment_data, trigger="interval", hours=6)
    # Update predictions daily
    scheduler.add_job(func=update_all_predictions, trigger="cron", hour=1) # 1 AM
    
    # Initial update on startup (non-blocking)
    threading.Thread(target=update_market_data, daemon=True).start()
    
    scheduler.start()


if __name__ == '__main__':
    print("Starting BVMT Market Data API...")
    print("Initializing data updater...")
    
    init_scheduler()
    
    print("API Server running on http://localhost:5000")
    print("\nAvailable endpoints:")
    print("  GET  /api/health              - Health check")
    print("  GET  /api/market/overview     - Market overview")
    print("  GET  /api/companies           - List all companies")
    print("  GET  /api/stock/<symbol>      - Stock quote")
    print("  GET  /api/stock/<symbol>/historical - Historical data")
    print("  GET  /api/index/<name>        - Index data")
    print("  GET  /api/news                - Latest news")
    print("  GET  /api/search?q=<query>    - Search stocks")
    print("  GET  /api/sectors             - Sectors list")
    print("  GET  /api/sentiment/market    - Overall sentiment")
    print("  GET  /api/sentiment/stock/<sym> - Stock sentiment")
    print("  POST /api/refresh             - Force data refresh")
    
    app.run(debug=True, host='0.0.0.0', port=5000)