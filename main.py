from fastapi import FastAPI, HTTPException, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse  
from pydantic import BaseModel
from google import genai
import PyPDF2
import io
import json
import os

app = FastAPI(title="AI ATS Resume Scorer")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the static folder and serve the frontend!
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def serve_frontend():
    return FileResponse("static/index.html")

# 3. Initialize the AI Client 
try:
    # os.getenv will look for a hidden variable named "GEMINI_API_KEY"
    api_key = os.getenv("GEMINI_API_KEY") 
    
    if not api_key:
        raise ValueError("API Key not found in environment variables!")
        
    client = genai.Client(api_key=api_key)
except Exception as e:
    print(f"Failed to initialize AI Client: {e}")

# 4. Define the Data Structure we expect from the user
class ATSRequest(BaseModel):
    resume_text: str
    job_description: str


# 5. The Upgraded PDF Scoring Endpoint
@app.post("/api/score")
async def score_resume(
    job_description: str = Form(...), 
    resume_file: UploadFile = File(...)
):
    # 1. Reject non-PDF files
    if not resume_file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload a PDF.")
    
    # 2. Extract the text from the uploaded PDF
    try:
        # Read the file directly from memory
        file_bytes = await resume_file.read()
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        
        resume_text = ""
        for page in pdf_reader.pages:
            extracted = page.extract_text()
            if extracted:
                resume_text += extracted
                
    except Exception as e:
        print("PDF Parsing Error:", e)
        raise HTTPException(status_code=500, detail="Could not read the PDF file.")

    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="The PDF appears to be empty or unreadable.")

    # --- THE AI PROMPT ENGINE 0 ---
    prompt = f"""
    You are an expert Technical Recruiter and ATS (Applicant Tracking System) scanner.
    I will provide you with a Job Description and a Candidate's Resume.
    
    Your job is to analyze the resume against the job description and provide a strict, objective evaluation.
    
    Job Description:
    {job_description}
    
    Candidate Resume:
    {resume_text}
    
    You MUST respond with ONLY a valid JSON object. Do not include any markdown formatting like ```json. 
    The JSON must have this exact structure:
    {{
        "match_score": <an integer between 0 and 100>,
        "summary": "<a 2-sentence summary of the candidate's fit>",
        "missing_keywords": ["<keyword1>", "<keyword2>"],
        "matched_skills": ["<skill1>", "<skill2>", "<skill3>"],
        "recommendations": ["<actionable tip 1>", "<actionable tip 2>"]
    }}
    """
    
    try:
        # Send the prompt to Gemini
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
        )
        
        ai_result = json.loads(response.text.strip())
        
        return {
            "status": "success",
            "data": ai_result
        }
        
    except Exception as e:
        print("AI Error:", e)
        raise HTTPException(status_code=500, detail="The AI Engine failed to process the request.")