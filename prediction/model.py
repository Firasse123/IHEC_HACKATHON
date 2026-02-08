import torch
import torch.nn as nn
import numpy as np
import pickle
import os
from sklearn.preprocessing import MinMaxScaler
from datetime import datetime, timedelta

# =========================
# Config
# =========================
SEQ_LEN = 30
FORECAST_DAYS = 5
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

# Ensure models directory exists
os.makedirs(MODEL_DIR, exist_ok=True)

class LSTMModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.lstm = nn.LSTM(1, 64, num_layers=2, batch_first=True, dropout=0.2)
        self.fc = nn.Linear(64, 1)

    def forward(self, x):
        # x shape: (batch, seq_len, 1)
        out, _ = self.lstm(x)
        # out shape: (batch, seq_len, 64)
        return self.fc(out[:, -1, :])

class LSTMPipeline:
    def __init__(self, symbol, seq_len=SEQ_LEN, forecast_days=FORECAST_DAYS):
        self.symbol = symbol.upper()
        self.seq_len = seq_len
        self.forecast_days = forecast_days
        self.model_path = os.path.join(MODEL_DIR, f"lstm_{self.symbol}.pt")
        self.scaler_path = os.path.join(MODEL_DIR, f"scaler_{self.symbol}.pkl")

        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = LSTMModel().to(self.device)
        self.scaler = None

    def _load_resources(self):
        if os.path.exists(self.model_path):
            try:
                self.model.load_state_dict(torch.load(self.model_path, map_location=self.device))
            except:
                pass # Structure might have changed
        
        if os.path.exists(self.scaler_path):
            with open(self.scaler_path, "rb") as f:
                self.scaler = pickle.load(f)

    def train_or_update(self, history_prices):
        """
        Train the model on the provided history.
        """
        if len(history_prices) < self.seq_len + 10:
            return False

        # Use up to 1000 last points for training if available
        prices_subset = history_prices[-1000:]
        prices = np.array(prices_subset).reshape(-1, 1)
        
        self.scaler = MinMaxScaler()
        prices_scaled = self.scaler.fit_transform(prices)

        # Prepare X and y
        X, y = [], []
        for i in range(self.seq_len, len(prices_scaled)):
            X.append(prices_scaled[i-self.seq_len:i])
            y.append(prices_scaled[i])
        
        X = torch.tensor(np.array(X), dtype=torch.float32).to(self.device)
        y = torch.tensor(np.array(y), dtype=torch.float32).to(self.device)

        optimizer = torch.optim.Adam(self.model.parameters(), lr=0.001)
        criterion = nn.MSELoss()
        
        self.model.train()
        epochs = 100
        for epoch in range(epochs):
            optimizer.zero_grad()
            outputs = self.model(X)
            loss = criterion(outputs, y)
            loss.backward()
            optimizer.step()
            
            if (epoch + 1) % 50 == 0:
                print(f"[Training] {self.symbol} - Epoch {epoch+1}/{epochs}, Loss: {loss.item():.6f}")

        # Save model + scaler
        torch.save(self.model.state_dict(), self.model_path)
        with open(self.scaler_path, "wb") as f:
            pickle.dump(self.scaler, f)
        
        return True

    def predict(self, history_prices):
        self._load_resources()
        self.model.eval()

        # If no scaler or model, we must train
        if self.scaler is None or not os.path.exists(self.model_path):
            print(f"[Prediction] No model/scaler found for {self.symbol}. Training now...")
            if not self.train_or_update(history_prices):
                print(f"[Prediction] Failed to train model for {self.symbol} (Insufficient data)")
                return []
        
        # Ensure we have enough history, pad if necessary
        if len(history_prices) < self.seq_len:
            history_prices = np.pad(history_prices, (self.seq_len - len(history_prices), 0), 'edge')
        
        last_seq = history_prices[-self.seq_len:]
        
        try:
            seq_scaled = self.scaler.transform(np.array(last_seq).reshape(-1, 1)).reshape(1, self.seq_len, 1)
        except Exception as e:
            print(f"[Prediction] Scaler transform error: {e}")
            return []

        seq_tensor = torch.tensor(seq_scaled, dtype=torch.float32).to(self.device)

        preds_scaled = []
        current_seq = seq_tensor.clone()

        for _ in range(self.forecast_days):
            with torch.no_grad():
                pred = self.model(current_seq)
            
            pred_val = pred.item()
            preds_scaled.append(pred_val)
            
            # Update sequence for next prediction
            new_val = torch.tensor([[[pred_val]]], dtype=torch.float32).to(self.device)
            current_seq = torch.cat((current_seq[:, 1:, :], new_val), dim=1)

        # Inverse scale
        preds = self.scaler.inverse_transform(np.array(preds_scaled).reshape(-1, 1)).flatten().tolist()
        return [round(p, 3) for p in preds]
