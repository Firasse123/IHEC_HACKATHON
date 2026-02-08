"""
Configuration file for BVMT Market Dashboard
Customize these settings to match your needs
"""

# API Server Configuration
API_CONFIG = {
    'host': '0.0.0.0',
    'port': 5000,
    'debug': True,  # Set to False in production
}

# Cache Configuration
CACHE_CONFIG = {
    'CACHE_TYPE': 'simple',  # Options: 'simple', 'redis', 'memcached'
    'CACHE_DEFAULT_TIMEOUT': 300,  # 5 minutes
    'CACHE_THRESHOLD': 500,  # Maximum number of items
}

# Scraper Configuration
SCRAPER_CONFIG = {
    'language': 'en-gb',  # Options: 'en-gb', 'fr', 'ar'
    'timeout': 10,  # Request timeout in seconds
    'retry_count': 3,  # Number of retries on failure
    'retry_delay': 2,  # Delay between retries in seconds
    'user_agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
}

# Update Schedule Configuration
UPDATE_CONFIG = {
    'market_data_interval': 5,  # Update market data every X minutes
    'companies_interval': 60,  # Update companies list every X minutes
    'news_interval': 10,  # Update news every X minutes
    'enable_auto_update': True,  # Enable/disable automatic updates
}

# Data Storage Configuration
DATA_CONFIG = {
    'data_directory': 'data',
    'backup_enabled': True,
    'backup_directory': 'backups',
    'max_backups': 10,  # Keep last N backups
}

# BVMT Website URLs
BVMT_URLS = {
    'base_url': 'https://www.bvmt.com.tn',
    'market_place': '/en-gb/market-place',
    'companies_list': '/en-gb/entreprises/list',
    'news': '/en-gb/actualites',
    'historical': '/en-gb/historique-cotations',
    'indices': '/en-gb/historique-indices',
}

# Dashboard Configuration
DASHBOARD_CONFIG = {
    'refresh_interval': 300000,  # Auto-refresh interval in milliseconds (5 min)
    'max_news_items': 10,
    'max_top_movers': 10,
    'chart_colors': {
        'positive': '#10b981',
        'negative': '#ef4444',
        'primary': '#2563eb',
    }
}

# Logging Configuration
LOGGING_CONFIG = {
    'level': 'INFO',  # Options: 'DEBUG', 'INFO', 'WARNING', 'ERROR'
    'format': '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    'file': 'bvmt_dashboard.log',
    'max_bytes': 10485760,  # 10MB
    'backup_count': 5,
}

# Feature Flags
FEATURES = {
    'enable_historical_data': True,
    'enable_news': True,
    'enable_search': True,
    'enable_sectors': True,
    'enable_export': True,  # Export data to CSV/Excel
}

# API Rate Limiting (optional - requires flask-limiter)
RATE_LIMIT_CONFIG = {
    'enabled': False,
    'default_limits': ['200 per day', '50 per hour'],
    'storage_url': 'memory://',
}

# RAG Configuration
OPENROUTER_API_KEY = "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"
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"