from bvmt_scraper import BVMTScraper
from datetime import datetime, timedelta

def test_historical():
    scraper = BVMTScraper(language='en-gb')
    symbol = "BIAT"
    
    # Calculate dates: last 7 days for a quick test
    end_date = datetime.now().strftime('%d-%m-%Y')
    start_date = (datetime.now() - timedelta(days=7)).strftime('%d-%m-%Y')
    
    print(f"Fetching historical data for {symbol} from {start_date} to {end_date}...")
    
    history = scraper.get_historical_data(symbol, start_date, end_date)
    
    if history:
        print(f"Successfully fetched {len(history)} days of data.")
        for day in history[:5]: # Show first 5 days
            print(day)
    else:
        print("Failed to fetch historical data or no data found for the period.")

if __name__ == "__main__":
    test_historical()
