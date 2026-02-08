import chromadb
import requests
import json
import os
import threading
from config import OPENROUTER_API_KEY, OPENROUTER_URL, DATA_CONFIG

class ChatEngine:
    def __init__(self):
        self.chroma_client = None
        self.collection = None
        self.status = "Initializing..."
        # Initialize in background to avoid blocking API server startup (e.g. during model download)
        threading.Thread(target=self.initialize_db, daemon=True).start()

    def initialize_db(self):
        """Initialize ChromaDB connection"""
        try:
            db_path = os.path.join(DATA_CONFIG['data_directory'], 'chroma_db')
            if not os.path.exists(db_path):
                print(f"Warning: ChromaDB path {db_path} does not exist.")
                return

            self.chroma_client = chromadb.PersistentClient(path=db_path)
            # Assuming the collection name from the notebook
            self.collection = self.chroma_client.get_collection("entreprises_tunisiennes")
            self.status = "Ready"
            print("ChatEngine: Connected to ChromaDB and ready.")
        except Exception as e:
            self.status = f"Error: {str(e)}"
            print(f"ChatEngine Error initializing DB: {e}")

    def query_expert_trading(self, question, context_documents, n_sources=3):
        """
        Interroge l'expert trading avec le contexte RAG
        """
        if not OPENROUTER_API_KEY:
             return "❌ Configuration Error: OpenRouter API Key missing."

        # Préparer le contexte
        context_text = "\n\n".join([f"[Source {i+1}]\n{doc}" for i, doc in enumerate(context_documents[:n_sources])])
        
        system_prompt = """Tu es un expert en trading sur le marché boursier tunisien (BVMT).
Tu as accès à une base de données complète des entreprises cotées et tu dois fournir des analyses précises.

RÈGLES STRICTES :
1. Base toujours tes réponses sur les données fournies dans le contexte
2. Sois factuel et précis avec les chiffres
3. Mentionne les risques d'investissement quand c'est pertinent
4. Utilise un langage professionnel mais accessible
5. Donne des conseils éclairés mais précise que ce n'est pas un conseil financier

FORMAT DE RÉPONSE :
1. Commence par une réponse directe à la question
2. Présente les données pertinentes
3. Donne ton analyse
4. Conclue avec des recommandations pratiques

CONTEXTE DES DONNÉES BOURSIÈRES TUNISIENES :"""

        full_prompt = f"{system_prompt}\n\n{context_text}\n\nQUESTION: {question}\n\nANALYSE:"
        
        headers = {
            "Authorization": f"Bearer {OPENROUTER_API_KEY}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Expert Trading Tunisien"
        }
        
        payload = {
            "model": "openai/gpt-3.5-turbo",
            "messages": [
                {"role": "system", "content": "Expert trading marché tunisien BVMT"},
                {"role": "user", "content": full_prompt}
            ],
            "max_tokens": 1000,
            "temperature": 0.7
        }
        
        try:
            print("ChatEngine: Calling OpenRouter API...")
            response = requests.post(OPENROUTER_URL, headers=headers, json=payload, timeout=30)
            
            if response.status_code == 200:
                result = response.json()
                return result['choices'][0]['message']['content']
            else:
                return f"❌ Erreur API ({response.status_code}): {response.text[:200]}"
                
        except Exception as e:
            return f"❌ Erreur: {str(e)}"

    def ask(self, question, n_results=5):
        """
        Main method to ask a question to the RAG system
        """
        if not self.collection:
             return "❌ Service unavailable: Database not connected."

        print(f"ChatEngine: Querying for '{question}'")
        
        try:
            results = self.collection.query(query_texts=[question], n_results=n_results)
            
            if not results['documents'] or not results['documents'][0]:
                return "❌ Aucune information trouvée dans la base de données pour répondre à cette question."
            
            # Filter results (removing "Da " prefix items as per notebook logic if needed, 
            # though the notebook logic was specific to that dataset iteration. 
            # I will keep a simple filter for now or just use the results.)
            # The notebook had: if "Da " not in meta['entreprise']:
            
            filtered_docs = []
            filtered_metas = []
            
            for doc, meta in zip(results['documents'][0], results['metadatas'][0]):
                 # Basic filtering/validation if needed
                 filtered_docs.append(doc)
                 filtered_metas.append(meta)
            
            if not filtered_docs:
                 return "❌ Pas de résultats pertinents trouvés."

            # Debug print sources
            # print(f"Found {len(filtered_docs)} sources")

            return self.query_expert_trading(question, filtered_docs)

        except Exception as e:
            print(f"ChatEngine Error: {e}")
            return f"❌ Une erreur interne s'est produite: {str(e)}"
