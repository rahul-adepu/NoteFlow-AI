# NoteFlow AI - AI-Powered Note Taking App

A modern, full-stack note-taking application built with Next.js, TypeScript, MongoDB, and Google Gemini AI integration.

## Features

### Core Features
- ✅ **User Authentication**: Secure registration and login with NextAuth.js
- ✅ **Notes Management**: Create, read, update, and delete notes
- ✅ **Search Functionality**: Search notes by title or content
- ✅ **Responsive Design**: Works seamlessly on desktop and mobile devices
- ✅ **Dark/Light Theme**: Toggle between themes for comfortable viewing

### AI Features
- 🤖 **AI Summary**: Generate concise summaries of long notes
- ✨ **AI Improve**: Enhance note content for clarity, grammar, and readability
- 🏷️ **AI Tags**: Auto-generate relevant tags for your notes

## Tech Stack

### Frontend
- **Next.js 14** with App Router
- **TypeScript** (strict mode)
- **shadcn/ui** for UI components
- **Tailwind CSS** for styling
- **React Hook Form** for form handling
- **Zod** for validation

### Backend
- **Next.js API Routes** for backend logic
- **MongoDB** with **Mongoose** for database
- **NextAuth.js** for authentication
- **bcryptjs** for password hashing

### AI Integration
- **Google Gemini API** (gemini-1.5-flash) for AI features

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- MongoDB database (local or MongoDB Atlas)
- Google Gemini API key

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd NoteFlow-AI
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   # Database
   MONGODB_URI=your_mongodb_connection_string
   
   # NextAuth
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your_nextauth_secret_key
   
   # Google Gemini AI
   GOOGLE_GEMINI_API_KEY=your_google_gemini_api_key
   ```
   
   **To get a Google Gemini API key:**
   1. Go to https://makersuite.google.com/app/apikey
   2. Sign in with your Google account
   3. Click "Create API Key"
   4. Copy the API key and add it to your `.env.local` file

   To generate a `NEXTAUTH_SECRET`, you can run:
   ```bash
   openssl rand -base64 32
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
NoteFlow-AI/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   ├── auth/          # Authentication endpoints
│   │   ├── notes/         # Notes CRUD endpoints
│   │   └── ai/            # AI feature endpoints
│   ├── auth/              # Authentication pages
│   └── dashboard/         # Dashboard and notes pages
├── components/            # React components
│   ├── ui/                # shadcn/ui components
│   └── ...                # Custom components
├── lib/                   # Utility functions and configurations
│   ├── db/                # Database models and connection
│   ├── auth.ts            # NextAuth configuration
│   └── utils.ts           # Utility functions
└── types/                 # TypeScript type definitions
```

## API Endpoints

### Authentication
- `POST /api/register` - Register a new user
- `POST /api/auth/signin` - Sign in (handled by NextAuth)
- `GET /api/auth/signout` - Sign out

### Notes
- `GET /api/notes` - Get all notes (with optional search query)
- `POST /api/notes` - Create a new note
- `GET /api/notes/[id]` - Get a specific note
- `PATCH /api/notes/[id]` - Update a note
- `DELETE /api/notes/[id]` - Delete a note

### AI Features
- `POST /api/ai` - Process AI requests (summary, improve, tags)

## Database Schema

### User Model
```typescript
{
  email: string (unique, required)
  name?: string
  password: string (hashed, required)
  createdAt: Date
  updatedAt: Date
}
```

### Note Model
```typescript
{
  userId: string (required, references User)
  title: string (required, max 500 chars)
  content: string (required)
  tags?: string[]
  createdAt: Date
  updatedAt: Date
}
```

## Usage

1. **Sign Up**: Create a new account at `/auth/signup`
2. **Sign In**: Log in at `/auth/signin`
3. **Create Notes**: Click "New Note" to create your first note
4. **Use AI Features**: 
   - Click "Generate Summary" to get a summary of your note
   - Click "Improve Note" to enhance the content
   - Click "Generate Tags" to auto-generate tags
5. **Search**: Use the search bar to find notes by title or content
6. **Edit/Delete**: Click the edit or delete buttons on any note card

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Environment Variables for Production
Make sure to set all environment variables in your hosting platform:
- `MONGODB_URI`
- `NEXTAUTH_URL` (your production URL)
- `NEXTAUTH_SECRET`
- `GOOGLE_GEMINI_API_KEY`

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## Security Notes

- Passwords are hashed using bcryptjs
- API routes are protected with NextAuth.js session validation
- User can only access their own notes
- Environment variables are used for sensitive data

## License

This project is built as a POC (Proof of Concept) for demonstration purposes.

## Support

For issues or questions, please open an issue in the repository.
