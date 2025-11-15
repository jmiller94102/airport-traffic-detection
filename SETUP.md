# Setup Guide - Aviation Safety Monitor

## Quick Setup (5 minutes)

### 1. Prerequisites

- Python 3.11+ (tested on 3.12)
- Web browser (Chrome, Firefox, or Safari)

### 2. Install Dependencies

```bash
# Navigate to project root
cd /Users/johnney-fivemiller/PythonLearning/hackathons/11-2025-project/flight-traffic-detection

# Create virtual environment (already done if venv/ exists)
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate  # On macOS/Linux
# OR
venv\Scripts\activate  # On Windows

# Install dependencies
pip install -r requirements.txt
```

### 3. Test Frontend

```bash
# Navigate to frontend directory
cd frontend

# Start HTTP server
python -m http.server 8080

# Open browser to: http://localhost:8080
```

**Test the demo:**
1. Select "SFO 2017 Near-Miss" from dropdown
2. Click "RUN SCENARIO"
3. Watch the risk meter climb and alerts appear!

### 4. Backend Setup (Coming Next)

The backend will be built following the project requirements. Key components:
- FastAPI REST API
- WebSocket server
- Pattern detection engine
- Risk analysis system
- State tracking

---

## Installed Dependencies

### Core Backend (Ready)
- ✅ FastAPI 0.104.1 - Web framework
- ✅ Uvicorn 0.24.0 - ASGI server
- ✅ Websockets 12.0 - WebSocket support
- ✅ Pydantic 2.5.0 - Data validation
- ✅ Aiosqlite 0.19.0 - Async database

### Data Processing (Ready)
- ✅ Numpy 2.3.4 - Numerical computing
- ✅ Pandas 2.3.3 - Data analysis
- ✅ Rapidfuzz 3.14.3 - String similarity (replaces Levenshtein)

### Testing (Ready)
- ✅ Pytest 7.4.3 - Testing framework
- ✅ Pytest-asyncio 0.21.1 - Async testing
- ✅ Httpx 0.25.1 - HTTP client for API testing

### Development Tools (Ready)
- ✅ Black 23.11.0 - Code formatter
- ✅ Flake8 6.1.0 - Linter
- ✅ Mypy 1.7.0 - Type checker

---

## Verify Installation

```bash
# Activate venv
source venv/bin/activate

# Check Python version
python --version
# Expected: Python 3.12.2 or similar

# Check FastAPI
python -c "import fastapi; print(f'FastAPI {fastapi.__version__}')"
# Expected: FastAPI 0.104.1

# Check other key packages
python -c "import uvicorn, websockets, pydantic, numpy, pandas; print('All imports successful!')"
# Expected: All imports successful!
```

---

## Project Structure

```
flight-traffic-detection/
├── venv/                      # Virtual environment (gitignored)
├── frontend/                  # Frontend dashboard (COMPLETE)
│   ├── index.html
│   ├── css/styles.css
│   ├── js/
│   │   ├── websocket.js
│   │   ├── runway_view.js
│   │   ├── alert_handler.js
│   │   └── dashboard.js
│   └── README.md
│
├── requirements.txt           # Python dependencies
├── .gitignore                 # Git ignore rules
├── SETUP.md                   # This file
├── project-requirements.md    # Full project specification
└── README.md                  # Project overview
```

---

## Common Issues

### Issue: `pip install` fails

**Solution:** Make sure you're in the virtual environment:
```bash
source venv/bin/activate
which python  # Should show venv/bin/python
```

### Issue: Frontend won't load

**Solution:** Check the HTTP server:
```bash
cd frontend
python -m http.server 8080
# Then open http://localhost:8080
```

### Issue: Port 8080 already in use

**Solution:** Use a different port:
```bash
python -m http.server 8888
# Then open http://localhost:8888
```

### Issue: Demo scenarios don't work

**Solution:**
1. Check browser console for errors (F12)
2. Clear browser cache
3. Try a different browser
4. Make sure all JS files are loading

---

## Next Steps

### For Frontend Testing
1. ✅ Virtual environment created
2. ✅ Dependencies installed
3. ✅ Frontend ready to test
4. ⏳ Try all demo scenarios

### For Backend Development
1. ⏳ Create project structure (src/ directory)
2. ⏳ Implement core modules (following project-requirements.md)
3. ⏳ Set up FastAPI app
4. ⏳ Implement WebSocket server
5. ⏳ Build pattern detection engine
6. ⏳ Connect frontend to backend

---

## Development Workflow

### Start Frontend Development
```bash
cd frontend
python -m http.server 8080
```

### Start Backend Development (when ready)
```bash
source venv/bin/activate
uvicorn src.api.main:app --reload --port 8000
```

### Run Tests (when backend is built)
```bash
source venv/bin/activate
pytest tests/ -v
```

### Format Code
```bash
source venv/bin/activate
black src/
```

### Lint Code
```bash
source venv/bin/activate
flake8 src/
```

### Type Check
```bash
source venv/bin/activate
mypy src/
```

---

## Performance Notes

- Virtual environment size: ~45 MB
- Total dependencies: 41 packages
- Frontend load time: <500ms
- Backend (when built) target: <2s startup

---

## Environment Variables (Future)

When you build the backend, create a `.env` file:

```bash
# .env
ENVIRONMENT=development
DEBUG=True
HOST=0.0.0.0
PORT=8000
DATABASE_PATH=data/aviation_safety.db
LOG_LEVEL=info
```

---

## Troubleshooting Commands

```bash
# Recreate virtual environment
rm -rf venv
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Update pip
pip install --upgrade pip

# Check installed packages
pip list

# Check for outdated packages
pip list --outdated

# Freeze current environment
pip freeze > requirements-frozen.txt
```

---

## Quick Reference

| Command | Description |
|---------|-------------|
| `source venv/bin/activate` | Activate virtual environment |
| `deactivate` | Deactivate virtual environment |
| `pip install -r requirements.txt` | Install dependencies |
| `python -m http.server 8080` | Start frontend server |
| `uvicorn src.api.main:app --reload` | Start backend (when built) |
| `pytest tests/` | Run tests |
| `black src/` | Format code |
| `flake8 src/` | Lint code |

---

**Setup Complete!** ✅

The virtual environment is ready, all dependencies are installed, and the frontend is ready to test. You can now:
1. Test the frontend demo scenarios
2. Start building the backend
3. Integrate frontend with backend when ready

Good luck with your hackathon! 🚀
