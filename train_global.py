import os
# Set environment variable BEFORE importing any other modules
os.environ['KMP_DUPLICATE_LIB_OK'] = 'TRUE'

import json
import torch
import numpy as np
from prediction.model import LSTMPipeline
from datetime import datetime, timedelta

DATA_DIR = 'data'

def run_global_training():
    print(f"Starting Robust Global Prediction Update - {datetime.now()}")
    
    results = {}
    history_files = [f for f in os.listdir(DATA_DIR) if f.startswith('history_') and f.endswith('.json')]
    
    print(f"Found {len(history_files)} stocks to process.")
    
    # Sort files to start with major ones first (optional)
    history_files.sort()
    
    count = 0
    success_count = 0
    
    for filename in history_files:
        count += 1
        symbol = filename.replace('history_', '').replace('.json', '')
        filepath = os.path.join(DATA_DIR, filename)
        
        if (count % 10 == 0):
            print(f"Processing stock {count}/{len(history_files)}: {symbol}...")
            
        try:
            with open(filepath, 'r') as f:
                history_data = json.load(f)
            
            # Need at least seq_len + some buffer
            if len(history_data) >= 35:
                # Use up to 1000 last points for training
                prices = [item['close'] for item in history_data[:1000]]
                prices.reverse() # Chronological
                
                pipeline = LSTMPipeline(symbol)
                # This will train with the NEW architecture automatically
                predictions = pipeline.predict(prices)
                
                if predictions:
                    last_price = prices[-1]
                    target_price = predictions[-1]
                    change_pct = ((target_price - last_price) / last_price) * 100
                    
                    # Generate future dates
                    last_date_str = history_data[0]['date']
                    last_date = datetime.strptime(last_date_str, '%Y-%m-%d')
                    future_dates = []
                    for i in range(1, 6):
                        next_date = last_date + timedelta(days=i)
                        future_dates.append(next_date.strftime('%Y-%m-%d'))
                    
                    pred_points = []
                    for date, price in zip(future_dates, predictions):
                        pred_points.append({'date': date, 'close': price})

                    results[symbol] = {
                        'symbol': symbol,
                        'last_price': round(last_price, 3),
                        'target_price': round(target_price, 3),
                        'change_pct': round(change_pct, 2),
                        'predictions': pred_points,
                        'updated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                    }
                    success_count += 1
        except Exception as e:
            # print(f"Error processing {symbol}: {e}")
            continue
            
    # Save final results
    with open(os.path.join(DATA_DIR, 'all_predictions.json'), 'w') as f:
        json.dump(results, f)
        
    print(f"\nFinalized global predictions for {success_count} stocks.")
    print(f"End time: {datetime.now()}")

if __name__ == "__main__":
    run_global_training()
