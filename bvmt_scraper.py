"""
BVMT (Bourse de Tunis) Web Scraper
Scrapes stock market data from the Tunisian Stock Exchange website
"""

import requests
from bs4 import BeautifulSoup
import json
import time
from datetime import datetime
from typing import Dict, List, Optional
import re

class BVMTScraper:
    """
    Web scraper for Tunisian Stock Exchange (BVMT) data
    """
    
    BASE_URL = "https://www.bvmt.com.tn"
    API_STOCKS_URL = f"{BASE_URL}/rest_api/rest/market/groups/11,12,52,95,99"
    API_STATS_URL = f"{BASE_URL}/rest_api/rest/market/statistics"
    API_INDICES_URL = f"{BASE_URL}/rest_api/rest/market/groups/00"
    API_NEWS_URL = f"{BASE_URL}/en-gb/actualites" # News is still HTML
    HISTORICAL_URL = f"{BASE_URL}/en-gb/historique-cotations"

    def __init__(self, language='en-gb'):
        """
        Initialize the scraper
        
        Args:
            language: Language preference ('en-gb', 'fr', or 'ar')
        """
        self.language = language
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            'Accept': 'application/json, text/plain, */*'
        })
    
    def get_market_overview(self) -> Dict:
        """
        Scrape market overview data including indices
        """
        try:
            # 1. Fetch Stats
            stats_resp = self.session.get(self.API_STATS_URL, timeout=10)
            stats_resp.raise_for_status()
            stats_json = stats_resp.json()
            
            # 2. Fetch Indices
            indices_resp = self.session.get(self.API_INDICES_URL, timeout=10)
            indices_resp.raise_for_status()
            indices_json = indices_resp.json()
            
            # 3. Fetch Stocks for Movers
            stocks_resp = self.session.get(self.API_STOCKS_URL, timeout=10)
            stocks_resp.raise_for_status()
            stocks_json = stocks_resp.json()
            
            stocks = stocks_json.get('markets', [])
            
            market_data = {
                'timestamp': datetime.now().isoformat(),
                'indices': self._extract_indices_api(indices_json),
                'market_stats': self._extract_market_stats_api(stats_json),
                'top_gainers': self._extract_top_movers_api(stocks, 'gainers'),
                'top_losers': self._extract_top_movers_api(stocks, 'losers'),
                'most_active': self._extract_most_active_api(stocks)
            }
            
            return market_data
        except Exception as e:
            print(f"Error fetching market overview: {e}")
            return {}
    
    def get_listed_companies(self) -> List[Dict]:
        """
        Scrape list of all companies listed on BVMT
        """
        try:
            response = self.session.get(self.API_STOCKS_URL, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            companies = []
            for item in data.get('markets', []):
                ref = item.get('referentiel', {})
                company = {
                    'symbol': ref.get('ticker', ''),
                    'isin': item.get('isin', ''),
                    'name': ref.get('stockName', ''),
                    'sector': ref.get('valGroup', ''),
                    'price': item.get('last', 0)
                }
                companies.append(company)
            
            return companies
        except Exception as e:
            print(f"Error fetching companies list: {e}")
            return []
    
    def get_stock_quote(self, symbol: str) -> Dict:
        """
        Get detailed quote for a specific stock
        """
        try:
            # We search in the full stock list
            companies = self.get_listed_companies()
            for company in companies:
                if company['symbol'].upper() == symbol.upper() or company['isin'] == symbol:
                    # In a real app we might fetch a more detailed endpoint
                    return company
            return {}
        except Exception as e:
            print(f"Error fetching quote for {symbol}: {e}")
            return {}
            
    def get_index_data(self, index_name: str) -> Dict:
        """
        Get data for a specific index
        """
        try:
            overview = self.get_market_overview()
            indices = overview.get('indices', {})
            return indices.get(index_name, {})
        except Exception as e:
            print(f"Error fetching data for index {index_name}: {e}")
            return {}
    
    def get_historical_data(self, symbol: str, start_date: str = None, end_date: str = None) -> List[Dict]:
        """
        Fetch historical stock data for a specific symbol
        
        Args:
            symbol: Ticker symbol (e.g., 'BIAT')
            start_date: Start date in DD-MM-YYYY format
            end_date: End date in DD-MM-YYYY format
        """
        try:
            # 1. Get ISIN for the symbol
            isin = self._get_symbol_isin(symbol)
            if not isin:
                print(f"Could not find ISIN for symbol: {symbol}")
                return []
            
            # 2. Get form tokens
            response = self.session.get(self.HISTORICAL_URL, timeout=15)
            response.raise_for_status()
            soup = BeautifulSoup(response.content, 'html.parser')
            
            form = soup.find('form', id='-form-search-cotations')
            if not form:
                # Try fallback id mapping from viewed HTML (Drupal sometimes changes these)
                form = soup.find('form', action=re.compile(r'historique-cotations'))
            
            if not form:
                print("Could not find historical search form")
                return []
            
            form_build_id = form.find('input', {'name': 'form_build_id'})['value']
            form_id = form.find('input', {'name': 'form_id'})['value']
            
            # 3. Setup dates (defaults to last 30 days if not provided)
            if not end_date:
                end_date = datetime.now().strftime('%d-%m-%Y')
            if not start_date:
                # Default to 30 days ago
                from datetime import timedelta
                start_date = (datetime.now() - timedelta(days=30)).strftime('%d-%m-%Y')
            
            # 4. POST form
            payload = {
                'intruments': isin,
                'day_from[date]': start_date,
                'day_to[date]': end_date,
                'op': 'Show',
                'form_build_id': form_build_id,
                'form_id': form_id
            }
            
            # Add headers to mimic AJAX/Form submission if needed
            headers = self.session.headers.copy()
            headers.update({
                'Content-Type': 'application/x-www-form-urlencoded',
                'Origin': self.BASE_URL,
                'Referer': self.HISTORICAL_URL
            })
            
            post_resp = self.session.post(self.HISTORICAL_URL, data=payload, headers=headers, timeout=20)
            post_resp.raise_for_status()
            
            # 5. Parse results
            result_soup = BeautifulSoup(post_resp.content, 'html.parser')
            return self._parse_historical_table(result_soup)
            
        except Exception as e:
            print(f"Error fetching historical data for {symbol}: {e}")
            return []

    def _get_symbol_isin(self, symbol: str) -> Optional[str]:
        """Map ticker symbol to ISIN"""
        if symbol.startswith('TN'): # Already an ISIN
            return symbol
            
        companies = self.get_listed_companies()
        for c in companies:
            if c['symbol'].upper() == symbol.upper():
                return c['isin']
        return None

    def _parse_historical_table(self, soup: BeautifulSoup) -> List[Dict]:
        """Parse the historical data table from results HTML"""
        history = []
        table = soup.find('table') # Usually the only table in results
        if not table:
            # Try finding by class or context if multiple tables exist
            tables = soup.find_all('table')
            for t in tables:
                if 'Session' in t.get_text() or 'Date' in t.get_text():
                    table = t
                    break
        
        if not table:
            return []
            
        rows = table.find_all('tr')
        if not rows:
            return []
            
        # First row is usually header
        header_row = rows[0]
        headers = [th.get_text(strip=True) for th in header_row.find_all(['th', 'td'])]
        
        # Data rows
        for row in rows[1:]:
            cols = row.find_all('td')
            if len(cols) < 5:
                continue
                
            data_row = {}
            # Standard columns: Date, Open, High, Low, Close, Volume
            # Note: We need to be careful as column order might change or be in French
            raw_data = [c.get_text(strip=True) for c in cols]
            
            # common format: Date | Opening | High | Low | Closing | Volume
            try:
                data_row = {
                    'date': raw_data[0],
                    'open': self._parse_number(raw_data[1]),
                    'high': self._parse_number(raw_data[2]),
                    'low': self._parse_number(raw_data[3]),
                    'close': self._parse_number(raw_data[4]),
                    'volume': self._parse_number(raw_data[5])
                }
                # Check for NaNs/Nones in critical fields
                if data_row['date'] and data_row['close'] is not None:
                    history.append(data_row)
            except (IndexError, ValueError):
                continue
                
        return history
    
    def _extract_indices_api(self, data) -> Dict:
        indices = {}
        for item in data.get('markets', []):
            name = item.get('referentiel', {}).get('stockName', '')
            indices[name] = {
                'value': item.get('last', 0),
                'change': item.get('change', 0),
                'change_percent': item.get('change_percent', 0) # API might use 'change' for both
            }
            # Handle API field discrepancy if needed
            if 'change' in item:
                indices[name]['change_percent'] = item['change']
        return indices
    
    def _extract_market_stats_api(self, data) -> Dict:
        stats = data.get('statitics', {})
        return {
            'highers': stats.get('highers', 0),
            'lowers': stats.get('lowers', 0),
            'inactives': stats.get('inactives', 0),
            'total_volume': stats.get('totalQuantities', 0),
            'total_value': stats.get('totalCapitals', 0)
        }
    
    def _extract_top_movers_api(self, stocks, mover_type: str) -> List[Dict]:
        # Sort stocks by change
        valid_stocks = [s for s in stocks if s.get('change') is not None]
        if mover_type == 'gainers':
            sorted_stocks = sorted(valid_stocks, key=lambda x: x.get('change', 0), reverse=True)
        else:
            sorted_stocks = sorted(valid_stocks, key=lambda x: x.get('change', 0))
        
        movers = []
        for s in sorted_stocks[:10]:
            if (mover_type == 'gainers' and s.get('change', 0) <= 0) or \
               (mover_type == 'losers' and s.get('change', 0) >= 0):
                continue
            
            ref = s.get('referentiel', {})
            movers.append({
                'symbol': ref.get('ticker', ''),
                'name': ref.get('stockName', ''),
                'price': s.get('last', 0),
                'change': s.get('change', 0),
                'change_percent': s.get('change', 0)
            })
        return movers
    
    def _extract_most_active_api(self, stocks) -> List[Dict]:
        sorted_stocks = sorted(stocks, key=lambda x: x.get('volume', 0), reverse=True)
        active = []
        for s in sorted_stocks[:10]:
            ref = s.get('referentiel', {})
            active.append({
                'symbol': ref.get('ticker', ''),
                'name': ref.get('stockName', ''),
                'volume': s.get('volume', 0),
                'price': s.get('last', 0)
            })
        return active

    def get_latest_news(self, limit: int = 10) -> List[Dict]:
        """
        Get latest market news (HTML Scraping)
        """
        try:
            url = f"{self.BASE_URL}/{self.language}/actualites"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.content, 'html.parser')
            news_items = []
            
            # Update selectors for news
            actus_list = soup.find('div', id='actus-list')
            if not actus_list:
                return []
                
            articles = actus_list.find_all('div', id='list-actu01')
            for article in articles[:limit]:
                date_elem = article.find('span', class_='orange')
                title_elem = article.find('span', class_='orange2')
                link_elem = article.find('a')
                
                # Summary is child text of the article div, after the p tag
                # We can extract it by getting the text and removing the date/title part
                full_text = article.get_text(strip=True)
                date_text = date_elem.get_text(strip=True) if date_elem else ""
                title_text = title_elem.get_text(strip=True) if title_elem else ""
                summary = full_text.replace(date_text, "").replace(title_text, "").strip()
                
                news_item = {
                    'title': title_text if title_text else 'Untitled',
                    'date': date_text if date_text else '',
                    'summary': summary,
                    'link': self.BASE_URL + link_elem['href'] if link_elem and link_elem.has_attr('href') else ''
                }
                news_items.append(news_item)
            
            return news_items
        except Exception as e:
            print(f"Error fetching news: {e}")
            return []

    @staticmethod
    def _parse_number(text: str) -> Optional[float]:
        """Parse number from text, handling various formats"""
        try:
            if isinstance(text, (int, float)):
                return float(text)
            cleaned = text.strip().replace(' ', '').replace(',', '.')
            return float(cleaned)
        except (ValueError, AttributeError, TypeError):
            return None
    
    def save_to_json(self, data: Dict, filename: str):
        """Save data to JSON file"""
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        print(f"Data saved to {filename}")


# Example usage
if __name__ == "__main__":
    scraper = BVMTScraper(language='en-gb')
    
    print("Fetching BVMT market data...")
    
    # Get market overview
    market_data = scraper.get_market_overview()
    if market_data:
        scraper.save_to_json(market_data, 'market_overview.json')
    
    # Get listed companies
    companies = scraper.get_listed_companies()
    if companies:
        scraper.save_to_json({'companies': companies}, 'companies.json')
        print(f"Found {len(companies)} listed companies")
    
    # Get latest news
    news = scraper.get_latest_news(limit=5)
    if news:
        scraper.save_to_json({'news': news}, 'news.json')
    
    print("Scraping complete!")