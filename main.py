
import os
import json
import re
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import fitz  # PyMuPDF
from google.oauth2 import service_account

# --- 1. CONFIGURATION & CREDENTIALS ---
BASE_DIR = Path(__file__).resolve().parent
KEY_PATH = BASE_DIR / "gcp-key.json"

PROJECT_ID = "gemma-503404"
LOCATION = "us-central1"

app = FastAPI(title="AI Study Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 2. VERTEX AI INITIALIZATION WITH DIRECT KEY ---
LLM_AVAILABLE = False
llm = None

try:
    from langchain_google_vertexai import VertexAI

    if KEY_PATH.exists():
        # Load credentials explicitly from key file
        credentials = service_account.Credentials.from_service_account_file(
            str(KEY_PATH)
        )

        llm = VertexAI(
            model_name="gemma-4-26b-a4b-it",
            project=PROJECT_ID,
            location=LOCATION,
            credentials=credentials,
            temperature=0.2,
            max_output_tokens=3072
        )
        LLM_AVAILABLE = True
        print(f"✓ Successfully authenticated with {KEY_PATH.name}")
    else:
        print(f"⚠️ Key file missing at {KEY_PATH}. Please place gcp-key.json in your backend directory.")

except Exception as e:
    print(f"⚠️ Failed to initialize Vertex AI: {e}")

# --- 3. HELPERS: TEXT EXTRACTION & CLEANING ---
def extract_and_clean_pdf(file_bytes: bytes) -> str:
    """Extracts text from PDF while handling split words and removing noisy formatting."""
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        raw_text_pages = []
        
        for i, page in enumerate(doc):
            text = page.get_text("text")
            if text.strip():
                raw_text_pages.append(text)
                
        raw_text = "\n".join(raw_text_pages)
        
        if not raw_text.strip():
            return ""

        # Remove non-printable characters
        cleaned = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]', '', raw_text)
        
        # Remove hyphenated line splits (e.g., "docu-\nment" -> "document")
        cleaned = re.sub(r'(\w+)-\n(\w+)', r'\1\2', cleaned)
        
        # Normalize whitespace
        cleaned = re.sub(r'[ \t]+', ' ', cleaned)
        cleaned = re.sub(r'\n\s*\n+', '\n\n', cleaned)
        
        return cleaned.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"PDF Processing Error: {str(e)}")


def parse_clean_json(raw_text: str) -> list:
    """Parses JSON array out of raw LLM outputs safely."""
    if not raw_text:
        raise ValueError("Model output was empty.")

    # Remove markdown fence wrappers
    cleaned = re.sub(r"```json\s*", "", raw_text, flags=re.IGNORECASE)
    cleaned = re.sub(r"```\s*", "", cleaned)

    # Locate array brackets
    start_idx = cleaned.find('[')
    end_idx = cleaned.rfind(']')

    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        cleaned = cleaned[start_idx : end_idx + 1]
    else:
        raise ValueError("Valid JSON array not found in AI response.")

    return json.loads(cleaned)


# --- 4. API ENDPOINTS ---
@app.get("/")
def read_root():
    return {
        "status": "Online", 
        "llm_connected": LLM_AVAILABLE, 
        "model": "gemma-4-26b-it"
    }


# --- 3. API ENDPOINTS ---
@app.post("/process-document")
async def process_document(
    file: UploadFile = File(...), 
    mode: str = Form("summarize")
):
    file_bytes = await file.read()
    extracted_text = extract_and_clean_pdf(file_bytes)
    
    if not extracted_text or len(extracted_text) < 50:
        raise HTTPException(
            status_code=400, 
            detail="Could not extract readable text from PDF. Check if it is scanned."
        )

    context = extracted_text[:30000]

    # --- MODE 1: SUMMARIZE ---
    if mode == "summarize":
        if LLM_AVAILABLE and llm:
            try:
                prompt = f"Summarize key study points from this text:\n\n{context}"
                response = llm.invoke(prompt)
                return {"result": str(response)}
            except Exception as e:
                print(f"Vertex AI Summary Error: {e}")

        return {
            "result": f"• Extracted {len(extracted_text)} characters from '{file.filename}'.\n\n"
                      f"Preview:\n{context[:400]}..."
        }

    # --- MODE 2: MCQ QUIZ ---
    elif mode == "mcq":
        if LLM_AVAILABLE and llm:
            try:
                prompt = f"""
System: Output strictly a JSON array containing 5 multiple choice questions based on the text below.

FORMAT:
[
  {{
    "question": "Question text here?",
    "options": ["A. Choice 1", "B. Choice 2", "C. Choice 3", "D. Choice 4"],
    "answer": "A",
    "explanation": "Direct reference to the document text."
  }}
]

DOCUMENT TEXT:
{context}
"""
                raw_response = llm.invoke(prompt)
                quiz_data = parse_clean_json(str(raw_response))
                return {"result": quiz_data}
            except Exception as e:
                print(f"Vertex AI MCQ Error: {e}")

        # Graceful fallback quiz if API call fails
        return {
            "result": [
                {
                    "question": f"Which document was processed from '{file.filename}'?",
                    "options": [f"A. {file.filename}", "B. Audio File", "C. Image File", "D. Spreadsheet"],
                    "answer": "A",
                    "explanation": "Extracted directly from the uploaded file header."
                }
            ]
        }

if __name__ == "__main__":
    import uvicorn
    print("Starting FastAPI server on http://127.0.0.1:8000 ...")
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)