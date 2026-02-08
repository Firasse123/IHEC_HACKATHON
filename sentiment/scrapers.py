import requests
from bs4 import BeautifulSoup
from datetime import datetime

class SentimentScrapers:
    """Collection of scrapers for external news sources for sentiment analysis."""
    
    @staticmethod
    def fetch_ilboursa_articles():
        """Fetch latest stock market articles from ilboursa.com"""
        try:
            url = "https://www.ilboursa.com/bourse/"
            r = requests.get(url, timeout=10)
            soup = BeautifulSoup(r.text, "html.parser")

            articles = []
            for a in soup.select("a"):
                title = a.get_text(strip=True)
                link = a.get("href")

                if title and link and "bours" in title.lower():
                    # Ensure absolute URL
                    if link.startswith("/"):
                        link = "https://www.ilboursa.com" + link
                        
                    articles.append({
                        "source": "ilboursa",
                        "url": link,
                        "title": title,
                        "text": "",
                        "published_at": datetime.utcnow().isoformat()
                    })
            return articles
        except Exception as e:
            print(f"Error fetching from ilboursa: {e}")
            return []

    @staticmethod
    def fetch_tustex_articles():
        """Fetch latest stock market articles from tustex.com"""
        try:
            url = "https://www.tustex.com"
            r = requests.get(url, timeout=10)
            soup = BeautifulSoup(r.text, "html.parser")

            articles = []
            for item in soup.select("a"):
                title = item.get_text(strip=True)
                link = item.get("href")

                if title and link and len(title) > 10:
                    # Ensure absolute URL
                    if link.startswith("/"):
                        link = "https://www.tustex.com" + link
                        
                    articles.append({
                        "source": "tustex",
                        "url": link,
                        "title": title,
                        "text": "",
                        "published_at": datetime.utcnow().isoformat()
                    })
            return articles
        except Exception as e:
            print(f"Error fetching from tustex: {e}")
            return []

    @staticmethod
    def fetch_bvmt_articles():
        """Fetch latest market news from BVMT website"""
        try:
            url = "https://www.bvmt.com.tn/fr/actualites-emetteurs"
            r = requests.get(url, timeout=10)
            soup = BeautifulSoup(r.text, "html.parser")

            articles = []
            for row in soup.select("a"):
                title = row.get_text(strip=True)
                link = row.get("href")

                if title and link and len(title) > 10:
                    # Ensure absolute URL
                    if link.startswith("/"):
                        link = "https://www.bvmt.com.tn" + link
                        
                    articles.append({
                        "source": "bvmt",
                        "url": link,
                        "title": title,
                        "text": "",
                        "published_at": datetime.utcnow().isoformat()
                    })
            return articles
        except Exception as e:
            print(f"Error fetching from BVMT: {e}")
            return []
