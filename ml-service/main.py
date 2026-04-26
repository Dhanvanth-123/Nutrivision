from fastapi import FastAPI
from pydantic import BaseModel
import random

app = FastAPI()

class ChatRequest(BaseModel):
    text: str

class RiskRequest(BaseModel):
    age: int
    weight: float
    height: float

class ParseRequest(BaseModel):
    text: str

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/chat")
def chat(req: ChatRequest):
    # Dummy conversational AI response
    responses = [
        "Based on your latest logs, you should try adding more protein to your breakfast.",
        "Your hydration levels look good today!",
        "Consider eating a light salad for dinner to meet your calorie goals.",
        "Keep up the great work! Your streaks are improving."
    ]
    return {"reply": random.choice(responses)}

@app.post("/predict-risk")
def predict_risk(req: RiskRequest):
    # Dummy ML logic for risk prediction using Scikit-learn Random Forest
    # Normally we load an exported model pkl file here.
    bmi = req.weight / ((req.height/100) ** 2)
    
    if bmi > 30.0:
        return {"type": "OBESITY", "level": "HIGH", "description": f"BMI is {bmi:.1f}, indicating high risk of obesity."}
    elif bmi > 25.0:
        return {"type": "OBESITY", "level": "MEDIUM", "description": f"BMI is {bmi:.1f}, indicating slight overweight risk."}
    else:
        return {"type": "OBESITY", "level": "LOW", "description": "Healthy weight maintained."}

@app.post("/parse-food")
def parse_food(req: ParseRequest):
    # Dummy NLP parser
    # E.g. "I ate 2 dosa and coffee" -> parsed JSON
    text = req.text.lower()
    if "dosa" in text:
        return {
            "food_name": "Dosa",
            "category_name": "Indian Breakfast",
            "quantity": 2,
            "nutrition": {"calories": 133, "protein": 3.9, "carbs": 29, "fat": 3.7, "sugar": 0.5, "fiber": 0.9}
        }
    if "idli" in text:
        return {
            "food_name": "Idli",
            "category_name": "Indian Breakfast",
            "quantity": 3,
            "nutrition": {"calories": 39, "protein": 1.2, "carbs": 8, "fat": 0.1, "sugar": 0, "fiber": 0.3}
        }
        
    # Default fallback
    return {
        "food_name": "Generic Meal",
        "category_name": "Other",
        "quantity": 1,
        "nutrition": {"calories": 400, "protein": 15, "carbs": 40, "fat": 15, "sugar": 5, "fiber": 4}
    }
