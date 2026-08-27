# Building an App from Scratch: Complete Beginner's Guide

A guide to building a full-stack app (iPhone app + Backend server + Database) with no prior experience.

---

## Part 1: What You're Building

### The Basic Idea
When you use an app on your phone, three things happen:

1. **Frontend (iPhone App)** — The visual app you see and tap on
2. **Backend (Server)** — The computer that processes your data and makes decisions
3. **Database** — The storage where your app saves data

```
Your iPhone
    ↓ (sends data via internet)
    ↓
Backend Server (Running on Mac/Cloud)
    ↓ (stores/retrieves data)
    ↓
Database (PostgreSQL)
```

**Example: Taking a food photo**
1. You open the app and tap "Take Photo" → Frontend
2. App sends photo to backend server
3. Server analyzes the photo using AI (Claude)
4. Server saves results to database
5. Server sends response back to your phone
6. You see the food analysis on your screen

---

## Part 2: Key Technologies Explained

### 1. **FastAPI** (Backend Framework)
**What is it?** A Python tool that makes it easy to build a server.

**Why use it?**
- Handles receiving requests from your iPhone
- Processes data (calculates nutrition, calls Claude AI, etc.)
- Saves/retrieves data from database
- Sends responses back to iPhone

**Analogy:** If your iPhone is a customer, FastAPI is the restaurant staff:
- Takes your order (request)
- Prepares it in the kitchen (processes)
- Delivers it to you (response)

**Example in NomNom:**
```python
# When iPhone sends a photo to backend:
@router.post("/analyze")
async def analyze_food_photo(file: UploadFile):
    image_bytes = await file.read()  # Read photo
    analysis = await ai_analyze(image_bytes)  # Use Claude to analyze
    return analysis  # Send back to iPhone
```

---

### 2. **SwiftUI** (iPhone Frontend)
**What is it?** A tool to build the visual interface for iPhone apps.

**Why use it?**
- Creates buttons, text boxes, images you see on screen
- Handles user interactions (taps, scrolls, etc.)
- Sends requests to backend server
- Displays responses from backend

**Analogy:** SwiftUI is like a painter painting the user interface.

**Example in NomNom:**
```swift
// Button user taps to take photo
Button(action: { viewModel.showCamera = true }) {
    HStack {
        Image(systemName: "camera.fill")
        Text("Take Photo")
    }
}
```

---

### 3. **PostgreSQL** (Database)
**What is it?** A tool to store data permanently.

**Why use it?**
- Saves food logs, user profiles, preferences
- Allows searching/filtering data quickly
- Keeps data safe and organized

**Analogy:** PostgreSQL is like a filing cabinet for your data.

**Example in NomNom:**
```
User Table:
| id | email | password |
|----|-------|----------|
| 1  | john@gmail.com | *** |
| 2  | jane@gmail.com | *** |

Food Log Table:
| id | user_id | food_name | calories |
|----|---------|-----------|----------|
| 1  | 1       | Salad     | 200      |
| 2  | 1       | Pizza     | 600      |
```

---

### 4. **Claude API** (AI Engine)
**What is it?** Anthropic's AI service you can call from your backend.

**Why use it?**
- Analyzes food photos and provides nutrition info
- Generates personalized recommendations
- Powers the chatbot

**Example in NomNom:**
```python
# Backend calls Claude to analyze a food photo
response = client.messages.create(
    model="claude-opus",
    messages=[
        {"role": "user", "content": "What food is in this photo?"}
    ]
)
# Claude responds: "This is a pizza with mushrooms and cheese"
```

---

### 5. **ngrok** (Internet Tunnel)
**What is it?** A tool that exposes your local backend to the internet.

**Why use it?**
- Your Mac has a local server running (only your computer can access it)
- Your iPhone on WiFi can't normally reach it
- ngrok creates a public URL that forwards traffic to your local server

**Analogy:** ngrok is like a tunnel under a wall. One end is your local server, the other end is the internet.

```
Your iPhone (on internet)
    ↓
ngrok (public URL: https://abcd1234.ngrok.dev)
    ↓
Your Mac's Local Server (localhost:8000)
```

---

### 6. **Claude Code** (AI Development Tool)
**What is it?** An AI assistant (Claude) that helps you write code.

**Why use it?**
- Explains how to build features
- Writes code for you
- Fixes bugs
- Answers questions about the project

**How you use it:**
```
You: "I want to add a button to take a photo"
Claude: [writes the code for you]
You: "It's not working"
Claude: [debugs and fixes it]
```

---

### 7. **Claude Code API** (Programmatic Access)
**What is it?** A way for your backend to call Claude AI from code.

**Why use it?**
- Your backend server can ask Claude questions programmatically
- Don't need to manually call Claude—it happens automatically

**Example:**
```python
# Your backend asks Claude to analyze food
from anthropic import Anthropic
client = Anthropic()
response = client.messages.create(
    model="claude-opus",
    messages=[{"role": "user", "content": "Analyze this food photo"}]
)
print(response.content)  # Claude's analysis
```

---

## Part 3: Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     YOUR iPhone (SwiftUI)                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  • Camera button, photo display                      │   │
│  │  • Coach chatbot UI                                  │   │
│  │  • Food diary                                        │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓
                (sends HTTP requests)
                            ↓
        ┌───────────────────────────────────────┐
        │     ngrok Internet Tunnel              │
        │  (https://xxxx.ngrok-free.dev)        │
        └───────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────────┐
        │   YOUR BACKEND SERVER (FastAPI)       │
        │  (Running on your Mac)                │
        │  ┌───────────────────────────────────┤
        │  │ API Endpoints:                    │
        │  │ • POST /analyze (photo analysis)  │
        │  │ • POST /chat (chatbot)            │
        │  │ • GET /food-logs (retrieve data)  │
        │  └───────────────────────────────────┤
        │  ┌───────────────────────────────────┤
        │  │ Also calls Claude API for AI      │
        │  └───────────────────────────────────┘
        └───────────────────────────────────────┘
                            ↓
        ┌───────────────────────────────────────┐
        │   PostgreSQL DATABASE                 │
        │  (Stores all your data)               │
        │  • Users                              │
        │  • Food logs                          │
        │  • Chat messages                      │
        └───────────────────────────────────────┘
```

---

## Part 4: Step-by-Step Setup Guide

### Step 0: Prerequisites
You need to install:
1. **Python** — Programming language for backend
2. **Xcode** — Tool to build iPhone apps
3. **PostgreSQL** — Database
4. **homebrew** — Package manager for Mac

```bash
# Check if you have them:
python --version
xcode-select --version
psql --version
brew --version
```

If any are missing, install them (ask Google "how to install [tool] on Mac").

---

### Step 1: Set Up Project Folder Structure

Create a folder for your entire project:

```
MyApp/
├── MyApp-Backend/          (Python/FastAPI server)
│   ├── src/
│   │   ├── api/
│   │   │   └── routes.py   (defines endpoints)
│   │   ├── models/
│   │   │   └── user.py     (database models)
│   │   └── app.py          (main server file)
│   ├── requirements.txt     (list of Python libraries needed)
│   └── .env                (secret keys and config)
│
└── MyApp-iOS/              (SwiftUI iPhone app)
    ├── MyApp/
    │   ├── App/
    │   │   └── MyAppApp.swift    (main app file)
    │   ├── Features/
    │   │   └── CameraView.swift  (screens)
    │   └── Core/
    │       └── Services/         (API calls)
    └── MyApp.xcodeproj     (Xcode project file)
```

---

### Step 2: Create Backend (FastAPI)

**Create the folder:**
```bash
mkdir MyApp-Backend
cd MyApp-Backend
python -m venv .venv          # Create virtual environment
source .venv/bin/activate     # Activate it
```

**Install FastAPI:**
```bash
pip install fastapi uvicorn anthropic sqlalchemy psycopg2-binary
```

**Create main file `src/app.py`:**
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Allow iPhone to make requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Your first endpoint
@app.get("/api/v1/health")
async def health_check():
    return {"status": "Backend is working!"}

# Start server:
# uvicorn src.app:app --reload --host 0.0.0.0 --port 8000
```

**Run it:**
```bash
uvicorn src.app:app --reload --host 0.0.0.0 --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

✅ Your backend is running!

---

### Step 3: Connect to PostgreSQL Database

**Start PostgreSQL:**
```bash
# On Mac with homebrew:
brew services start postgresql
psql postgres  # Connect to database
```

**Create a database:**
```sql
CREATE DATABASE myapp;
\q  # Quit
```

**Connect FastAPI to database:**

Create `src/database.py`:
```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
import os

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://user:password@localhost/myapp"
)

engine = create_async_engine(DATABASE_URL)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
```

**In your `app.py`, add:**
```python
from src.database import engine
from src.models import Base

# Create tables on startup
@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
```

✅ Your database is connected!

---

### Step 4: Create Your First API Endpoint

**Create `src/api/food_logs.py`:**
```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from src.database import get_db

router = APIRouter(prefix="/api/v1/food-logs")

@router.post("/analyze")
async def analyze_food_photo(
    file: UploadFile,
    db: AsyncSession = Depends(get_db)
):
    """iPhone sends a photo, backend analyzes it"""
    image_bytes = await file.read()
    
    # TODO: Call Claude to analyze photo
    # TODO: Save to database
    
    return {
        "foodName": "Pizza",
        "calories": 600,
        "protein": 25
    }
```

**In `app.py`, register the router:**
```python
from src.api.food_logs import router as food_logs_router

app.include_router(food_logs_router)
```

✅ You have an endpoint!

---

### Step 5: Add Claude AI Integration

**Set up Anthropic API key:**
```bash
# Create .env file
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env
```

**Create `src/services/ai_service.py`:**
```python
from anthropic import Anthropic
import os
import base64

client = Anthropic()

async def analyze_food_photo(image_bytes: bytes) -> dict:
    """Use Claude to analyze a food photo"""
    
    # Convert image to base64 for Claude
    base64_image = base64.standard_b64encode(image_bytes).decode("utf-8")
    
    # Call Claude with vision capability
    response = client.messages.create(
        model="claude-opus",
        max_tokens=1024,
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image",
                        "source": {
                            "type": "base64",
                            "media_type": "image/jpeg",
                            "data": base64_image,
                        },
                    },
                    {
                        "type": "text",
                        "text": "Analyze this food photo. Return JSON with: foodName, calories, protein, carbs, fat"
                    }
                ],
            }
        ],
    )
    
    # Parse Claude's response
    import json
    response_text = response.content[0].text
    return json.loads(response_text)
```

**Update your endpoint to use it:**
```python
from src.services.ai_service import analyze_food_photo

@router.post("/analyze")
async def analyze_food(file: UploadFile, db: AsyncSession = Depends(get_db)):
    image_bytes = await file.read()
    analysis = await analyze_food_photo(image_bytes)  # ← Uses Claude
    return analysis
```

✅ Your backend can now use AI!

---

### Step 6: Create iPhone Frontend (SwiftUI)

**Open Xcode:**
```bash
cd MyApp-iOS
open MyApp.xcodeproj
```

**Create `APIClient.swift`:**
```swift
import Foundation

class APIClient {
    let baseURL = "http://localhost:8000"  // For simulator
    // For real iPhone: "https://xxx.ngrok-free.dev"
    
    func analyzePhoto(imageData: Data) async throws -> [String: Any] {
        let url = URL(string: "\(baseURL)/api/v1/food-logs/analyze")!
        
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        
        // Create multipart form data
        let boundary = UUID().uuidString
        request.setValue("multipart/form-data; boundary=\(boundary)", 
                         forHTTPHeaderField: "Content-Type")
        
        var body = Data()
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"file\"; filename=\"photo.jpg\"\r\n".data(using: .utf8)!)
        body.append("Content-Type: image/jpeg\r\n\r\n".data(using: .utf8)!)
        body.append(imageData)
        body.append("\r\n--\(boundary)--\r\n".data(using: .utf8)!)
        
        request.httpBody = body
        
        let (data, response) = try await URLSession.shared.data(for: request)
        
        let json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
        return json
    }
}
```

**Create `CameraView.swift`:**
```swift
import SwiftUI

struct CameraView: View {
    @State var analysis: [String: Any]?
    @State var isLoading = false
    
    var body: some View {
        VStack {
            if let analysis = analysis {
                Text("Food: \(analysis["foodName"] ?? "Unknown")")
                Text("Calories: \(analysis["calories"] ?? 0)")
            } else {
                Button("Take Photo") {
                    Task {
                        // Simulated photo data
                        let photoData = UIImage(systemName: "photo")?.pngData() ?? Data()
                        isLoading = true
                        analysis = try? await APIClient().analyzePhoto(imageData: photoData)
                        isLoading = false
                    }
                }
            }
        }
    }
}
```

✅ Your iPhone app can now call the backend!

---

### Step 7: Connect Everything with ngrok

**Install ngrok:**
```bash
brew install ngrok
```

**Create ngrok tunnel:**
```bash
ngrok http 8000
```

You'll see:
```
Forwarding                    https://abc123def.ngrok-free.dev -> http://localhost:8000
```

**Update iPhone to use ngrok URL:**

In `APIClient.swift`:
```swift
let baseURL = "https://abc123def.ngrok-free.dev"
```

**Now your iPhone can reach your backend over the internet!**

---

## Part 5: The Complete Data Flow

Let's trace what happens when your friend takes a photo:

```
1. User taps "Take Photo" button
   ↓
2. SwiftUI CameraView shows camera
   ↓
3. User takes photo
   ↓
4. App calls: APIClient.analyzePhoto(imageData)
   ↓
5. iPhone sends HTTPS request to:
   POST https://abc123def.ngrok-free.dev/api/v1/food-logs/analyze
   (with photo as multipart form data)
   ↓
6. ngrok receives request and forwards to:
   POST http://localhost:8000/api/v1/food-logs/analyze
   ↓
7. FastAPI backend receives request
   ↓
8. Backend calls: analyze_food_photo(image_bytes)
   ↓
9. AI Service encodes image to base64
   ↓
10. Calls Claude API (via Anthropic Python SDK)
    ↓
11. Claude analyzes photo: "This is pizza, 600 calories, 25g protein"
    ↓
12. Backend saves result to PostgreSQL database
    ↓
13. Backend returns JSON response:
    {
        "foodName": "Pizza",
        "calories": 600,
        "protein": 25
    }
    ↓
14. iPhone receives response
    ↓
15. SwiftUI displays: "Food: Pizza, Calories: 600"
    ↓
16. User sees result! ✅
```

---

## Part 6: Common Questions

### Q: Why do I need ngrok?
**A:** Your Mac's server only works on your local network. ngrok creates a public URL so your iPhone (when not at home) can reach it.

### Q: What's the difference between localhost:8000 and the ngrok URL?
**A:**
- `localhost:8000` = Only works on your Mac
- `ngrok-free.dev` = Works from anywhere via internet

### Q: Can I skip the database?
**A:** Not really. You need to save user data somewhere. Database is the standard way.

### Q: Do I need Claude API?
**A:** No, but it makes your app smart. You could just return hardcoded data for testing.

### Q: How much does this cost?
**A:**
- FastAPI: Free
- PostgreSQL: Free
- ngrok: Free (limited)
- Claude API: ~$0.01-$1 per request depending on usage

### Q: Can I host this on the internet permanently?
**A:** Yes, but you'd deploy to a cloud service like AWS, Google Cloud, or Heroku (not just your Mac).

---

## Part 7: Next Steps for Your Friends

1. **Start simple** — Just get the backend running and test it with curl
2. **Then add database** — Connect PostgreSQL
3. **Then add iPhone app** — Build basic SwiftUI screens
4. **Then connect them** — Make iPhone call backend
5. **Then add AI** — Integrate Claude API
6. **Then deploy** — Use ngrok for development, cloud hosting for production

---

## Part 8: Helpful Commands Reference

```bash
# Backend
python -m venv .venv          # Create environment
source .venv/bin/activate     # Activate it
pip install fastapi uvicorn   # Install libraries
uvicorn src.app:app --reload  # Run server

# Database
psql postgres                 # Connect to database
CREATE DATABASE myapp;        # Create database
\d                           # List tables

# ngrok
ngrok http 8000              # Create tunnel

# Testing
curl http://localhost:8000/api/v1/health  # Test backend
```

---

## Summary

| Component | What It Does | Language |
|-----------|------------|----------|
| **iPhone App** | Visual interface, takes user input | Swift |
| **FastAPI** | Receives requests, processes data, sends responses | Python |
| **PostgreSQL** | Stores data permanently | SQL |
| **Claude API** | Provides AI capabilities | (Called from Python) |
| **ngrok** | Makes local server accessible via internet | (Tunneling tool) |
| **Xcode** | IDE for building iPhone apps | (IDE, not language) |
| **Claude Code** | AI assistant that helps write code | (Not code itself) |

---

**You now understand how to build a full-stack app!** 🚀
