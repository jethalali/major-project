from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or restrict to ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
model_name = "facebook/roberta-hate-speech-dynabench-r4-target"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForSequenceClassification.from_pretrained(model_name)

@app.post("/analyze_text")
def classify_hate(data: dict):
    text = data["text"]
    inputs = tokenizer(text, return_tensors="pt")
    outputs = model(**inputs)
    probs = torch.softmax(outputs.logits, dim=1)
    label_id = torch.argmax(probs).item()
    label = model.config.id2label[label_id]
    score = probs[0][label_id].item()
    return {"label": label, "score": float(score)}

# while True:
#     text = input("Enter text: ").strip()
#     if not text:
#         break
#     label, score = classify_hate(text)
#     print(f"Prediction: {label} (confidence: {score:.3f})")