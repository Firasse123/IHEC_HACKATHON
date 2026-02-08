#!/usr/bin/env python3
"""
Setup script for BVMT Market Dashboard
Automates installation and initial configuration
"""

import os
import sys
import subprocess
import platform

def print_header(text):
    """Print a formatted header"""
    print("\n" + "=" * 60)
    print(f"  {text}")
    print("=" * 60 + "\n")

def print_success(text):
    """Print success message"""
    print(f"[OK] {text}")

def print_error(text):
    """Print error message"""
    print(f"[ERROR] {text}")

def check_python_version():
    """Check if Python version is compatible"""
    print_header("Checking Python Version")
    version = sys.version_info
    print(f"Python {version.major}.{version.minor}.{version.micro}")
    
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print_error("Python 3.8 or higher is required!")
        return False
    
    print_success("Python version is compatible")
    return True

def install_dependencies():
    """Install required Python packages"""
    print_header("Installing Dependencies")
    
    try:
        print("Installing packages from requirements.txt...")
        subprocess.check_call([
            sys.executable, "-m", "pip", "install", "-r", "requirements.txt"
        ])
        print_success("All dependencies installed successfully")
        return True
    except subprocess.CalledProcessError:
        print_error("Failed to install dependencies")
        return False

def create_directories():
    """Create necessary directories"""
    print_header("Creating Directories")
    
    directories = ['data', 'backups', 'logs']
    
    for directory in directories:
        if not os.path.exists(directory):
            os.makedirs(directory)
            print_success(f"Created directory: {directory}/")
        else:
            print(f"Directory already exists: {directory}/")
    
    return True

def create_env_file():
    """Create .env file for environment variables"""
    print_header("Creating Environment File")
    
    if os.path.exists('.env'):
        print("Environment file already exists")
        return True
    
    env_content = """# BVMT Dashboard Environment Variables

# Flask Configuration
FLASK_ENV=development
FLASK_DEBUG=True

# API Configuration
API_HOST=0.0.0.0
API_PORT=5000

# Scraper Configuration
SCRAPER_LANGUAGE=en-gb
SCRAPER_TIMEOUT=10

# Update Intervals (minutes)
MARKET_UPDATE_INTERVAL=5
NEWS_UPDATE_INTERVAL=10

# Cache Configuration
CACHE_TYPE=simple
CACHE_TIMEOUT=300
"""
    
    try:
        with open('.env', 'w') as f:
            f.write(env_content)
        print_success("Created .env file")
        return True
    except Exception as e:
        print_error(f"Failed to create .env file: {e}")
        return False

def test_imports():
    """Test if all required packages can be imported"""
    print_header("Testing Package Imports")
    
    packages = [
        'requests',
        'bs4',
        'flask',
        'flask_cors',
        'flask_caching',
        'apscheduler'
    ]
    
    all_ok = True
    for package in packages:
        try:
            __import__(package)
            print_success(f"{package} imported successfully")
        except ImportError:
            print_error(f"Failed to import {package}")
            all_ok = False
    
    return all_ok

def create_systemd_service():
    """Create systemd service file for Linux"""
    if platform.system() != 'Linux':
        return True
    
    print_header("Creating Systemd Service")
    
    service_content = f"""[Unit]
Description=BVMT Market Dashboard API Server
After=network.target

[Service]
Type=simple
User={os.getenv('USER', 'www-data')}
WorkingDirectory={os.getcwd()}
Environment="PATH={os.getcwd()}/venv/bin"
ExecStart={sys.executable} api_server.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
"""
    
    service_file = 'bvmt-dashboard.service'
    
    try:
        with open(service_file, 'w') as f:
            f.write(service_content)
        print_success(f"Created systemd service file: {service_file}")
        print(f"\nTo install the service:")
        print(f"  sudo cp {service_file} /etc/systemd/system/")
        print(f"  sudo systemctl daemon-reload")
        print(f"  sudo systemctl enable bvmt-dashboard")
        print(f"  sudo systemctl start bvmt-dashboard")
        return True
    except Exception as e:
        print_error(f"Failed to create service file: {e}")
        return False

def run_initial_test():
    """Run initial test of the scraper"""
    print_header("Running Initial Test")
    
    try:
        print("Testing BVMT scraper...")
        from bvmt_scraper import BVMTScraper
        
        scraper = BVMTScraper()
        print("Scraper initialized successfully")
        
        # Try to get some basic data
        print("Attempting to fetch companies list...")
        companies = scraper.get_listed_companies()
        
        if companies:
            print_success(f"Successfully fetched {len(companies)} companies")
            
            # Save to data directory
            import json
            with open('data/companies.json', 'w') as f:
                json.dump({'companies': companies}, f, indent=2)
            print_success("Saved companies data to data/companies.json")
        else:
            print("[WARNING] No companies data retrieved (website may be down)")
        
        return True
        
    except Exception as e:
        print_error(f"Initial test failed: {e}")
        print("\nThis may be normal if:")
        print("  - BVMT website is temporarily unavailable")
        print("  - Your internet connection is down")
        print("  - The website structure has changed")
        return False

def print_next_steps():
    """Print next steps for the user"""
    print_header("Setup Complete!")
    
    print("Next steps:")
    print("\n1. Start the API server:")
    print("   python api_server.py")
    print("\n2. Open the dashboard:")
    print("   Open dashboard.html in your web browser")
    print("\n3. Access the API:")
    print("   http://localhost:5000/api/health")
    print("\nFor more information, see README.md")
    print("\n" + "=" * 60)

def main():
    """Main setup function"""
    print_header("BVMT Market Dashboard - Setup")
    
    steps = [
        ("Checking Python version", check_python_version),
        ("Installing dependencies", install_dependencies),
        ("Creating directories", create_directories),
        ("Creating environment file", create_env_file),
        ("Testing imports", test_imports),
        ("Creating systemd service", create_systemd_service),
        ("Running initial test", run_initial_test),
    ]
    
    for step_name, step_func in steps:
        if not step_func():
            print_error(f"Setup failed at: {step_name}")
            print("\nPlease fix the error and run setup again.")
            sys.exit(1)
    
    print_next_steps()
    print_success("Setup completed successfully!")

if __name__ == "__main__":
    main()