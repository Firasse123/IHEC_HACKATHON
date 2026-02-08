import requests
import json
import time

def test_chat_api():
    url = 'http://localhost:5000/api/chat'
    headers = {'Content-Type': 'application/json'}
    data = {'query': 'Quelles sont les meilleures banques?'}
    
    print(f"Testing Chat API at {url}...")
    try:
        response = requests.post(url, headers=headers, json=data, timeout=60)
        if response.status_code == 200:
            print("[OK] API Request Successful")
            print("Response:")
            print(json.dumps(response.json(), indent=2, ensure_ascii=False))
        else:
            print(f"[FAIL] API Request Failed: {response.status_code}")
            print(response.text)
    except Exception as e:
        print(f"[ERROR] Connection Error: {e}")
        print("Ensure the API server is running (restart start_server.bat if needed).")

if __name__ == "__main__":
    test_chat_api()
