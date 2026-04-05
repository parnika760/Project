# FruitGuard AI - Quick Start Guide

## 🚀 Getting Started in 5 Minutes

### Option 1: Using Startup Scripts (Recommended)

#### Windows
Double-click `start-dev.bat` from the project root directory.

#### macOS/Linux
```bash
chmod +x start-dev.sh
./start-dev.sh
```

### Option 2: Manual Setup

#### Step 1: Backend Setup
```bash
# Navigate to backend folder
cd backend

# Create Python virtual environment (Windows)
python -m venv venv
venv\Scripts\activate

# Create Python virtual environment (macOS/Linux)
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the server
python main.py
```

The backend will be available at: `http://localhost:8000`

#### Step 2: Frontend Setup (New Terminal/Command Prompt)
```bash
# From project root directory
npm install
npm run dev
```

The frontend will be available at: `http://localhost:5173`

## 📋 Prerequisites Checklist

- [ ] Node.js 16.x or higher
- [ ] Python 3.8 or higher
- [ ] fruit_model.pth file in project root
- [ ] Stable internet connection

## ✅ Verify Installation

### Check Backend
Visit: `http://localhost:8000/api/health`

You should see: `{"status": "healthy", "model": "loaded"}`

### Check Frontend
Visit: `http://localhost:5173`

You should see the FruitGuard AI home page

### Check API Documentation
Visit: `http://localhost:8000/docs`

You'll see the Swagger UI with all available endpoints

## 🎯 First Test

1. Open `http://localhost:5173` in your browser
2. Upload an image of a fruit (sample images provided in the UI)
3. Click "Run Analysis"
4. View the disease detection results

## 📁 Important Files

- `fruit_model.pth` - Pre-trained PyTorch model (must be in project root)
- `backend/main.py` - FastAPI server
- `src/App.jsx` - React main component
- `src/pages/Home.jsx` - Disease detection page
- `src/pages/Dashboard.jsx` - Analytics dashboard

## 🐛 Troubleshooting

### "Module not found" Error
```bash
# Backend
pip install -r backend/requirements.txt

# Frontend
npm install
```

### Backend connection refused
- Make sure backend is running on port 8000
- Check firewall settings
- Verify port 8000 is not in use: `lsof -i :8000` (macOS/Linux)

### React development server not starting
```bash
# Clear npm cache
npm cache clean --force
rm -rf node_modules
npm install
npm run dev
```

### Model not loading error
- Ensure `fruit_model.pth` is in the project root directory
- Check file permissions
- Verify file is not corrupted (should be > 100MB)

## 📱 Development Tools

### React DevTools Browser Extension
Recommended for debugging React components

### FastAPI Interactive Docs
Visit `http://localhost:8000/docs` for Swagger UI
Visit `http://localhost:8000/redoc` for ReDoc documentation

### VS Code Extensions
- ES7+ React/Redux/React-Native snippets
- Python
- Pylance
- Tailwind CSS IntelliSense

## 🔧 Environment Configuration

Create a `.env.local` file in the project root for development:
```
VITE_API_URL=http://localhost:8000
VITE_APP_TITLE=FruitGuard AI
VITE_DEBUG=true
```

## 📦 Building for Production

### Frontend Build
```bash
npm run build
```
Output will be in `dist/` folder

### Backend Production
```bash
# Using Gunicorn
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 backend.main:app
```

## 🐳 Docker Setup (Alternative)

```bash
# Build and run with Docker Compose
docker-compose up --build
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:8000`

## 💾 Database & Storage

Currently uses:
- **Frontend**: localStorage for scan history
- **Backend**: In-memory data (no persistent DB)

For production, consider adding:
- PostgreSQL for scan history
- Redis for caching
- S3 for image storage

## 🌐 API Usage Example

```javascript
// Upload image and get prediction
const formData = new FormData();
formData.append('file', imageFile);

const response = await fetch('http://localhost:8000/predict', {
  method: 'POST',
  body: formData
});

const result = await response.json();
console.log(result);
```

## 📖 Project Structure

```
.
├── src/                    # React frontend
│   ├── components/        # Reusable components
│   ├── pages/            # Page components
│   ├── hooks/            # Custom hooks
│   ├── utils/            # Utility functions
│   └── App.jsx           # Main component
├── backend/              # FastAPI backend
│   ├── main.py          # Server
│   ├── model.py         # Model inference
│   └── requirements.txt
├── fruit_model.pth       # Pre-trained model
├── package.json         # Frontend dependencies
├── README.md            # Documentation
└── start-dev.*          # Startup scripts
```

## 🚨 Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Port 8000 already in use | `lsof -i :8000` to find process, kill it with `kill -9 <PID>` |
| Port 5173 already in use | Run `npm run dev -- --port 5174` |
| CORS errors | Check that both servers are running on correct ports |
| Slow first inference | Model loading can take 30-60 seconds first time |
| GPU memory issues | Backend is CPU-only by default |
| Image format rejected | Use JPG, PNG, or GIF format only |

## 📞 Support

- Check the main `README.md` for full documentation
- Review `backend/main.py` for API endpoint details
- Check browser console (F12) for frontend errors
- Use FastAPI docs at `http://localhost:8000/docs`

## 🎓 Learning Resources

- [React Docs](https://react.dev)
- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [PyTorch Docs](https://pytorch.org/docs/stable/index.html)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

## ✨ Next Steps

After running the application:
1. Explore the sample disease predictions
2. Try batch uploading multiple images
3. Check the analytics dashboard
4. Review API documentation
5. Customize the treatment database as needed

Happy farming! 🌾

---

**Need Help?**
- Check `README.md` for detailed documentation
- Review error messages in console
- Check backend logs for API errors
