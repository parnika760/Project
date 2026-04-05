# Windows Installation Guide for FruitGuard AI

This guide walks you through setting up FruitGuard AI on Windows step-by-step.

## Prerequisites Checklist

- [ ] Windows 10 or Windows 11
- [ ] Administrator access
- [ ] At least 4GB RAM
- [ ] 2GB free disk space

## Step 1: Install Node.js

1. Download Node.js from https://nodejs.org/
   - Choose "LTS" (Long Term Support) version
   - 16.x or higher is recommended

2. Run the installer
   - Accept license terms
   - Keep all default settings
   - Click "Install"

3. Verify installation:
   ```bash
   node --version
   npm --version
   ```
   You should see version numbers for both

## Step 2: Install Python

1. Download Python from https://www.python.org/downloads/
   - Download Python 3.10 or 3.11 (3.8+ works)

2. Run the installer
   - **IMPORTANT**: Check "Add Python to PATH"
   - Click "Install Now"
   - Wait for installation to complete

3. Verify installation:
   ```bash
   python --version
   pip --version
   ```
   You should see version numbers for both

## Step 3: Clone/Prepare Project

1. Open Command Prompt or PowerShell
   - Press `Win + R`
   - Type `cmd` or `powershell`
   - Press Enter

2. Navigate to your project folder:
   ```bash
   cd C:\Users\YourName\OneDrive\Desktop\SEPM
   ```

## Step 4: Install Python Dependencies

1. Navigate to backend folder:
   ```bash
   cd backend
   ```

2. Create virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate virtual environment:
   ```bash
   venv\Scripts\activate
   ```
   You should see `(venv)` at the start of your command line

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
   This will take 2-5 minutes

5. Verify installation:
   ```bash
   pip list
   ```
   You should see FastAPI, PyTorch, etc. in the list

## Step 5: Install Node Dependencies

1. Open a new Command Prompt/PowerShell (keep the other one open)

2. Navigate to project root:
   ```bash
   cd C:\Users\YourName\OneDrive\Desktop\SEPM
   ```

3. Install dependencies:
   ```bash
   npm install
   ```
   This will take 1-3 minutes

4. Verify installation:
   ```bash
   npm list --depth=0
   ```

## Step 6: Quick Start!

### Option A: Use Startup Script (EASIEST)

1. Go to project folder in File Explorer
2. Find `start-dev.bat`
3. Double-click it
4. You should see two command windows open

Wait 10-15 seconds, then:
- Open browser to `http://localhost:5173` (Frontend)
- Open browser to `http://localhost:8000/docs` (API Docs)

### Option B: Manual Start

**Terminal 1 - Start Backend:**
```bash
cd C:\Users\YourName\OneDrive\Desktop\SEPM\backend
venv\Scripts\activate
python main.py
```

Wait for: `INFO:     Application startup complete`

**Terminal 2 - Start Frontend:**
```bash
cd C:\Users\YourName\OneDrive\Desktop\SEPM
npm run dev
```

Wait for: `ready in xxx ms`

Then open browser:
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000`
- API Docs: `http://localhost:8000/docs`

## Testing the Installation

1. Frontend loads (Home page with upload box)? ✅
2. Can you see sample image cards? ✅
3. API docs accessible at localhost:8000/docs? ✅

If all are yes, you're good to go!

## Troubleshooting

### Issue: "Python is not recognized"
**Solution:** 
- Restart Command Prompt
- Or reinstall Python and check "Add Python to PATH"
- Or use full path: `C:\Python310\python.exe`

### Issue: "npm is not recognized"
**Solution:**
- Restart Command Prompt
- Or reinstall Node.js
- Or use full path: `C:\Program Files\nodejs\npm.cmd`

### Issue: "Module not found" errors
**Solution:**
```bash
# Backend
cd backend
pip install -r requirements.txt

# Frontend
npm install
```

### Issue: Port 8000 or 5173 already in use
**Solution:**
```bash
# Find what's using port 8000
netstat -ano | findstr :8000

# Find process ID (PID) and kill it
taskkill /PID <PID> /F

# To use different port:
npm run dev -- --port 5174
```

### Issue: "ModuleNotFoundError: No module named 'fastapi'"
**Solution:**
```bash
cd backend
venv\Scripts\activate
pip install -r requirements.txt
```

### Issue: Slow startup first time
**This is normal!** First inference can take 30-60 seconds as the model loads.

### Issue: White screen at localhost:5173
**Solution:**
1. Check browser console (F12) for errors
2. Make sure backend is running
3. Check that npm dev server started ("ready in xxx ms")
4. Try hard refresh: `Ctrl + Shift + R`

## First Use

1. **Upload an image:**
   - Click upload area or drag image
   - Supported: JPG, PNG, GIF

2. **See results:**
   - Disease name
   - Confidence percentage
   - Severity level
   - Treatment recommendations

3. **Explore features:**
   - Sample images section
   - Try batch upload
   - Check analytics dashboard
   - View API documentation

## File Locations

Important files are located at:
- Frontend code: `C:\Users\YourName\OneDrive\Desktop\SEPM\src`
- Backend code: `C:\Users\YourName\OneDrive\Desktop\SEPM\backend`
- Model file: `C:\Users\YourName\OneDrive\Desktop\SEPM\fruit_model.pth`

## Production Build

To create optimized production build:

```bash
npm run build
```

Output will be in `dist/` folder

## Stopping the Application

1. Close both Command Prompt windows, OR
2. Press `Ctrl + C` in each window

## Need Help?

1. Read `README.md` for detailed docs
2. Read `QUICKSTART.md` for quick guide
3. Check browser console (F12) for errors
4. Check command prompt for error messages
5. Visit `http://localhost:8000/docs` for API info

## System Requirements

Minimum:
- Windows 10+
- 4GB RAM
- 2GB disk space
- Python 3.8+
- Node.js 16+

Recommended:
- Windows 11
- 8GB+ RAM
- SSD (faster startup)
- Python 3.10+
- Node.js 18+

## Useful Windows Terminal Commands

```bash
# List files
ls
dir

# Change directory
cd folder_name
cd C:\path\to\folder

# Go back one folder
cd ..

# Go to home
cd ~

# Clear screen
clear   # PowerShell
cls     # Command Prompt

# Run another program
start program_name
```

## Next Steps

1. ✅ Installation complete
2. ✅ Application running
3. 📖 Read README.md for full documentation
4. 🧪 Try uploading test images
5. 🔧 Customize treatments in backend/model.py
6. 🎨 Modify colors in tailwind.config.js

---

**Welcome to FruitGuard AI! 🌾**

Questions? Check PROJECT_SUMMARY.md or README.md for more info.
