# ATS Score Resume

A minimal Python web app for analyzing resume text for ATS (Applicant Tracking System) compliance and score.

## Project Structure

- `main.py` - Flask (or similar) app entry point.
- `requirements.txt` - Python dependencies.
- `Dockerfile` - container build instructions.
- `static/` - frontend files (`index.html`, `script.js`, `style.css`).

## Setup

1. Clone or copy the repository.
2. Create a virtual environment:
   ```bash
   python -m venv .venv
   .\.venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Run Locally

```bash
python main.py
```

Then open the browser at `http://127.0.0.1:5000`.

## Docker

Build:
```bash
docker build -t ats-score-resume .
```

Run:
```bash
docker run -p 5000:5000 ats-score-resume
```

## GitHub Upload Notes

Make sure `.gitignore` contains:

- `__pycache__/`
- `*.pyc`
- `.venv/`, `venv/`, `env/`
- `.vscode/`, `.idea/`
- OS artifacts like `.DS_Store`, `Thumbs.db`

## Contribution

Pull requests welcome. Use issues for bug reports or feature ideas.

## License

Add your license details here (MIT, Apache-2.0, etc.).
