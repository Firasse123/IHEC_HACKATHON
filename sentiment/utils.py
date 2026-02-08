import re

def detect_lang(text: str) -> str:
    """Detect if text is Arabic or French (default)."""
    if re.search(r"[\u0600-\u06FF]", text):
        return "ar"
    return "fr"

def extract_tickers(title: str, text: str, tickers_dict: dict):
    """Extract ticker symbols from content based on a dictionary of aliases."""
    content = (title + " " + (text or "")).lower()
    found = []

    for ticker, aliases in tickers_dict.items():
        for a in aliases:
            if a.lower() in content:
                found.append(ticker)
                break

    return list(set(found))
