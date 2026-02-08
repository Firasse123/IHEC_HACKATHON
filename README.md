# BVMT Market Dashboard & Web Scraper

A robust, real-time data collection and visualization system for the Tunisian Bourse (BVMT). This project fetches live market statistics, indices, company information, and news, serving it through a local REST API and a modern web dashboard.

## 🚀 Key Features

- **Live Market Tracking**: Real-time updates for indices like TUNINDEX and sector-specific performance.
- **Top Movers**: Automated identification of the daily top 10 gainers, losers, and most active stocks.
- **Company Directory**: Comprehensive list of listed companies with symbols, ISINs, and current prices.
- **Market News**: Continuous scraping of latest press releases and announcements.
- **Local REST API**: A standard Flask-based API for programmatic access to the data.
- **Modern Dashboard**: A clean, responsive interface to view the market at a glance.

## 🏗️ Technical Architecture

The project is built with a modular architecture separated into three main layers:

### 1. Data Collection Layer (`bvmt_scraper.py`)
Unlike traditional crawlers, this scraper uses a hybrid approach for maximum reliability:
- **Direct API Extraction**: It identifies and calls internal BVMT JSON endpoints used by their frontend. This bypasses the need for complex DOM parsing of dynamic AngularJS components.
- **Targeted Scraping**: Uses `BeautifulSoup` to extract news from the Drupal-based announcement section, where direct APIs are not available.

### 2. Backend API Layer (`api_server.py`)
A Flask application that acts as the data orchestrator:
- **Data Refresh**: Automatically triggers the scraper at regular intervals (configured in `config.py`).
- **Persistence**: Saves processed data into JSON files in the `data/` directory for high performance and offline access.
- **Endpoints**:
    - `GET /api/market/overview`: Returns indices, stats, and top movers.
    - `GET /api/companies`: Returns the full list of listed securities.
    - `GET /api/news`: Returns the latest market announcements.
    - `POST /api/refresh`: Manually triggers a data update.

### 3. Frontend Dashboard (`dashboard.html`)
A vanilla web application that consumes the local API:
- Uses **Axios** for asynchronous data fetching.
- Implements a responsive grid system for market stats.
- Includes a live search feature for the company list.

## 🛠️ Setup & Installation

### Prerequisites
- Python 3.8 or higher
- A modern web browser

### Installation Steps
1. **Prepare Environment**:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Initialize the Project**:
   ```bash
   python setup.py
   ```

## 🚥 How to Run

1. **Start the API Server**:
   ```bash
   python api_server.py
   ```
   The server will start at `http://localhost:5000` and immediately perform an initial data pull.

2. **Open the Dashboard**:
   Simply open `dashboard.html` in your browser. It will automatically connect to the local API and display the data.

## 📁 Project Structure

- `bvmt_scraper.py`: Core logic for extracting data from the Tunisian Bourse.
- `api_server.py`: Flask backend and data scheduler.
- `dashboard.html`: The visual interface.
- `config.py`: Centralized configuration for URLs and refresh timers.
- `data/`: Local storage for cached JSON data.
- `setup.py`: Environment configuration and dependency verification.

## 📝 License
This project is for educational and financial research purposes. Please respect the BVMT terms of service regarding data usage frequencies.
