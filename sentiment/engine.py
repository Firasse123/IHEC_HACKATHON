from transformers import pipeline

_classifier = pipeline(
    "text-classification",
    model="lxyuan/distilbert-base-multilingual-cased-sentiments-student"
)

def predict_sentiment(title: str, text: str = ""):
    """Predict sentiment of title and text combined."""
    content = (title + " " + (text or ""))[:512]
    result = _classifier(content)[0]
    return result["label"].lower(), float(result["score"])
