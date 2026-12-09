
from google import genai
from app.config import settings

client = genai.Client(api_key=settings.gemini_api_key)

print("Checking available transcription models...")

try:
    for model in client.models.list():
        if "transcribe" in model.name.lower():
            print("Model:", model.name)
            print("Supported actions:", model.supported_actions)

except Exception as exc:
    print(type(exc).__name__, str(exc))
