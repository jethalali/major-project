from transformers import AutoModelForSequenceClassification, AutoTokenizer, pipeline
from hate_classification import classify_hate
# path to your saved model folder
local_model_path = "./hate-speech"

model = AutoModelForSequenceClassification.from_pretrained(local_model_path)
tokenizer = AutoTokenizer.from_pretrained(local_model_path)

classifier = pipeline(
    "text-classification",
    model=model,
    tokenizer=tokenizer,
    top_k=None
)

text = "i love you"
label, score=classify_hate(text)
if(label=="hate"):
    result = classifier(text)
    print(result)
else:
    print("NA")