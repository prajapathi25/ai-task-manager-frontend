# 🎨 SyncSaS AI Task Manager – Frontend

The frontend of **SyncSaS AI Task Manager** is a modern, responsive user interface that allows users to manage their daily tasks efficiently.

## ✨ Features

- User Registration
- User Login
- JWT Authentication
- Secure API Communication
- Task Management Dashboard
- Create, View, Update, and Delete Tasks
- Responsive UI
- AI-Powered Task Features (Planned)

## 🛠️ Technologies Used

- React.js
- JavaScript
- Axios
- CSS
- Vite

## 📁 Folder Structure

```text
frontend/
│
├── public/
│
├── src/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── context/
│   ├── hooks/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── .env
├── .gitignore
├── index.html
├── package.json
└── README.md
```

*Adjust the structure above to match the actual project files.*

## ⚙️ Installation

### 1. Navigate to Frontend

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the frontend root directory.

```env
VITE_API_URL=http://localhost:5000
```

### 4. Start Development Server

```bash
npm run dev
```

The frontend will normally run at:

```text
http://localhost:5173
```

## 🔗 Backend API Integration

The frontend communicates with the backend using Axios.

### API Base URL

```javascript
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export default API;
```

### Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |

**Important:** The correct login endpoint is `/api/auth/login`. Avoid accidentally using `/auth/login` or duplicating `/api`.

## 🔐 Authentication Flow

1. User enters login credentials.
2. Frontend sends credentials to the backend.
3. Backend validates credentials.
4. Backend returns a JWT token.
5. Frontend stores the token according to the authentication implementation.
6. Token is included in protected API requests.

## 🚀 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint (if configured) |

## 🌱 Future Enhancements

- AI-powered task suggestions
- Smart task prioritization
- Productivity analytics
- Notifications and reminders
- Dark mode
- Improved dashboard UI

## 👨‍💻 Author

**Your Name**

## 📄 License

For educational and personal development purposes.
