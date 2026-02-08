import pandas as pd
import numpy as np
import json
import os
from datetime import datetime
from pathlib import Path

class AnomalyDetector:
    def __init__(self, data_dir='data', window_days=30):
        self.data_dir = Path(data_dir)
        self.window_days = window_days

    def load_stock_data(self, symbol):
        """Load historical data for a symbol from JSON"""
        filepath = self.data_dir / f"history_{symbol}.json"
        if not filepath.exists():
            return None
        
        try:
            df = pd.read_json(filepath)
            if df.empty:
                return None
            
            # Clean column names and convert date (BVMT uses dayfirst)
            df['date'] = pd.to_datetime(df['date'], dayfirst=True)
            df = df.sort_values('date').reset_index(drop=True)
            
            # Ensure numeric columns
            for col in ['open', 'high', 'low', 'close', 'volume']:
                if col in df.columns:
                    df[col] = pd.to_numeric(df[col], errors='coerce')
            
            # Filter out zero prices which are usually data errors
            df = df[df['close'] > 0].copy()
            
            if df.empty:
                return None

            # Handle NaNs in high/low if they exist
            df['high'] = df['high'].fillna(df['close'])
            df['low'] = df['low'].fillna(df['close'])
            
            return df
        except Exception as e:
            print(f"Error loading data for {symbol}: {e}")
            return None

    def detect_volume_anomalies(self, df, symbol, seuil_sigma=3):
        """Detect volume spikes (> 3 sigma)"""
        if len(df) < self.window_days:
            return []

        # Mean and std on sliding window
        df['volume_mean'] = df['volume'].rolling(window=self.window_days, min_periods=10).mean()
        df['volume_std'] = df['volume'].rolling(window=self.window_days, min_periods=10).std()
        
        # Avoid division by zero
        df['z_score'] = np.where(df['volume_std'] > 0, 
                                 (df['volume'] - df['volume_mean']) / df['volume_std'], 
                                 0)
        
        # Deviation %
        df['deviation_pct'] = np.where(df['volume_mean'] > 0,
                                      (df['volume'] - df['volume_mean']) / df['volume_mean'] * 100,
                                      0)

        anomalies = df[df['z_score'] > seuil_sigma].copy()
        
        results = []
        for _, row in anomalies.iterrows():
            results.append({
                'symbol': symbol,
                'date': row['date'].strftime('%Y-%m-%d'),
                'type': 'VOLUME_ANORMAL',
                'severity': 'CRITIQUE' if row['z_score'] > 5 else 'MEDIUM',
                'description': f"Volume spike detected: {row['volume']:,.0f} (+{row['deviation_pct']:.1f}%)",
                'details': {
                    'volume': float(row['volume']),
                    'mean': float(row['volume_mean']),
                    'z_score': float(row['z_score']),
                    'deviation': float(row['deviation_pct'])
                }
            })
        return results

    def detect_price_variations(self, df, symbol, seuil_pct=5):
        """Detect abnormal price variations (> 5%)"""
        if len(df) < 2:
            return []

        df['prev_close'] = df['close'].shift(1)
        df['var_pct'] = ((df['close'] - df['prev_close']) / df['prev_close']) * 100

        anomalies = df[abs(df['var_pct']) > seuil_pct].copy()
        
        results = []
        for _, row in anomalies.iterrows():
            if pd.isna(row['var_pct']): continue
            results.append({
                'symbol': symbol,
                'date': row['date'].strftime('%Y-%m-%d'),
                'type': 'VARIATION_ANORMALE',
                'severity': 'CRITIQUE' if abs(row['var_pct']) > 10 else 'MEDIUM',
                'description': f"Price variation: {row['var_pct']:+.1f}%",
                'details': {
                    'variation': float(row['var_pct']),
                    'prev_price': float(row['prev_close']),
                    'curr_price': float(row['close'])
                }
            })
        return results

    def detect_suspicious_patterns(self, df, symbol):
        """Detect suspicious trading patterns"""
        if len(df) < 5:
            return []

        # Pattern: High intraday volatility (> 5%) with low volume (relative)
        df['intraday_vol'] = ((df['high'] - df['low']) / df['low']) * 100
        df['vol_mean'] = df['volume'].rolling(window=10, min_periods=5).mean()
        
        # Suspicious: Volatility > 5% AND volume < 0.5 * average volume
        df['is_suspicious'] = (df['intraday_vol'] > 5) & (df['volume'] < 0.5 * df['vol_mean']) & (df['volume'] > 0)

        anomalies = df[df['is_suspicious']].copy()
        
        results = []
        for _, row in anomalies.iterrows():
            results.append({
                'symbol': symbol,
                'date': row['date'].strftime('%Y-%m-%d'),
                'type': 'PATTERN_SUSPECT',
                'severity': 'LOW',
                'description': f"High volatility ({row['intraday_vol']:.1f}%) on low volume",
                'details': {
                    'intraday_vol': float(row['intraday_vol']),
                    'volume': float(row['volume']),
                    'avg_volume': float(row['vol_mean'])
                }
            })
        return results

    def analyze_stock(self, symbol):
        """Run all detections for a stock and return latest anomalies"""
        df = self.load_stock_data(symbol)
        if df is None:
            return []

        all_anomalies = []
        all_anomalies.extend(self.detect_volume_anomalies(df, symbol))
        all_anomalies.extend(self.detect_price_variations(df, symbol))
        all_anomalies.extend(self.detect_suspicious_patterns(df, symbol))
        
        return all_anomalies

    def analyze_all(self, days_ago=30):
        """Analyze all stocks and return recent anomalies"""
        symbols = [f.stem.replace('history_', '') for f in self.data_dir.glob('history_*.json')]
        all_results = []
        for s in symbols:
            all_results.extend(self.analyze_stock(s))
        
        # Filter for recent anomalies only
        cutoff_date = datetime.now() - pd.Timedelta(days=days_ago)
        recent_results = [r for r in all_results if datetime.strptime(r['date'], '%Y-%m-%d') >= cutoff_date]
        
        # Sort by date descending
        recent_results.sort(key=lambda x: x['date'], reverse=True)
        return recent_results

if __name__ == "__main__":
    detector = AnomalyDetector()
    results = detector.analyze_all()
    print(f"Detected {len(results)} anomalies.")
    with open('data/anomalies.json', 'w') as f:
        json.dump(results, f, indent=2)
