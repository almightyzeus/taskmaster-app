# TaskMaster - Collaborative Task Tracking System

A robust backend system for a task tracking and management application that facilitates collaboration and organization within teams or projects.

## Features

- 🔐 **User Authentication** - Secure JWT-based authentication with bcrypt password hashing
- 📋 **Task Management** - Complete CRUD operations with filtering, sorting, searching, and pagination
- 👥 **Team Collaboration** - Create teams, manage members, and assign tasks
- 💬 **Comments & Discussions** - Add comments to tasks for team discussions
- 📎 **Attachments** - Support for file attachments (PDF, images, documents, spreadsheets)
- 👤 **User Profiles** - Manage user information and team memberships
- � **Email Notifications** - Automatic email alerts for task assignments, status changes, and comments
- 🤖 **AI Integration** - Auto-generate task descriptions and get AI-powered task summaries and priority classification

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt
- **File Upload**: multer
- **Email Service**: Nodemailer
- **AI Service**: OpenAI API
- **Testing**: Jest + Supertest
- **CORS**: Enabled for cross-origin requests

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas cloud)
- npm or yarn

### Installation

1. **Clone the repository**
  ```bash
  git clone <repository-url>
  cd taskmaster-app
  ```

2. **Install dependencies**
  ```bash
  npm install
  ```

3. **Create environment file**
  ```bash
  # macOS / Linux
  cp .env.example .env

  # Windows (cmd.exe)
  copy .env.example .env
  ```

4. **Update `.env` with your configuration**
  ```env
  MONGO_URI=mongodb://localhost:27017/taskmaster
  JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
  PORT=5000
  NODE_ENV=development
  ```

5. **Start the development server**
  ```bash
  npm run dev
  ```

  For production:
  ```bash
  npm start
  ```

The server will start on `http://localhost:5000`

## Project Structure

```
taskmaster-app/
├── src/
│   ├── config/          # Database configuration
│   ├── controllers/     # Business logic (auth, task, team)
│   ├── middlewares/     # Authentication & validation
│   ├── models/          # MongoDB schemas (5 models)
│   ├── routes/          # API routes (27 endpoints)
│   ├── services/        # Business services (upload, email, AI)
│   ├── tests/           # Jest test suite (68+ test cases)
│   ├── utils/           # Utility functions
│   └── server.js        # Express app initialization
├── jest.config.js       # Jest configuration
├── .env.example         # Environment variables template
├── APIDOC.md           # Complete API documentation
├── package.json        # Project dependencies
└── README.md           # This file
```

## API Documentation

For complete API documentation including all 27 endpoints, request/response examples, and query parameters, see [**APIDOC.md**](./APIDOC.md).

### Quick API Reference

**Base URL**: `http://localhost:5000/api`

**Authentication**:
- All protected endpoints require a Bearer token
- Tokens obtained from `/auth/login` or `/auth/register`
- Tokens expire after 7 days

**Main Endpoint Groups**:

| Endpoint | Methods | Purpose |
|----------|---------|---------|
| `/auth` | POST | User registration, login, profile management |
| `/tasks` | GET, POST, PUT, DELETE | Task CRUD, comments, attachments |
| `/teams` | GET, POST, PUT, DELETE | Team management, member operations |

See [APIDOC.md](./APIDOC.md) for detailed endpoint documentation with examples.

## Database Models

The application uses 5 MongoDB schemas:

1. **User** - User accounts with authentication
2. **Task** - Tasks with priority, status, assignments, and relationships
3. **Team** - Teams with members and collaborative spaces
4. **Comment** - Task discussions
5. **Attachment** - File attachments to tasks

For detailed schema definitions, see [APIDOC.md](./APIDOC.md#database-models).

## Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run a specific test file (using Jest directly)
# Use npx so it runs the local project version of jest
npx jest tests/auth.test.js

# Run tests in watch mode
npm test -- --watch
```

**Test Coverage**: 68+ test cases covering authentication, task management, and team operations (70%+ code coverage).

## Environment Variables

Required environment variables (see `.env.example`):

```env
# Database
MONGO_URI=mongodb://localhost:27017/taskmaster

# Authentication
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Server
PORT=5000
NODE_ENV=development

# Email Service (Optional)
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# AI Service (Optional)
OPENAI_API_KEY=your_openai_api_key
```

## Security Considerations

- ✅ Passwords hashed using bcrypt (10 salt rounds)
- ✅ JWT tokens expire after 7 days
- ✅ All protected routes require valid JWT authentication
- ✅ Password field excluded from user queries
- ✅ CORS enabled for secure cross-origin requests
- ✅ Input validation on all endpoints
- ✅ Authorization checks for task/team operations

## Features in Detail

### Authentication
- User registration with email validation
- Secure login with JWT token generation
- Profile management (name, phone, avatar, bio)
- Password change with old password verification

### Task Management
- Create tasks with auto-generated AI descriptions (optional)
- Advanced filtering (status, priority, assignee, team)
- Full-text search in title and description
- Flexible sorting by any field
- Pagination support
- Task status workflow (open → in-progress → completed)
- Priority levels (low, medium, high)

### Team Collaboration
- Create and manage teams
- Add/remove team members
- Team-specific task assignment
- Join/leave public teams
- Creator-only update/delete permissions

### Comments & Discussions
- Add comments to tasks
- View all comments with author info
- Delete own comments

### File Attachments
- Upload files to tasks (PDF, images, documents, spreadsheets)
- 5MB file size limit (configurable)
- Automatic filename sanitization
- Delete uploaded attachments

### Email Notifications
- Task assignment notifications
- Status change alerts
- Comment notifications
- Team invitation emails
- Graceful fallback to console logging if email service unavailable

### AI Integration
- Auto-generate task descriptions
- Summarize task descriptions
- Classify task priority using AI
- Graceful degradation if API key not configured

## Future Enhancements

- [ ] Real-time notifications using WebSockets (Socket.io)
- [ ] Task activity timeline/history
- [ ] Advanced reporting and analytics
- [ ] Task templates and automation
- [ ] Bulk operations
- [ ] API rate limiting
- [ ] API versioning
- [ ] Integration with Slack, Teams, etc.

## Contributing

1. Create a feature branch (`git checkout -b feature/amazing-feature`)
2. Write tests for your changes
3. Ensure tests pass (`npm test`)
4. Commit changes (`git commit -m 'Add amazing feature'`)
5. Push to branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, please:
- Open an issue on the repository
- Check existing documentation in APIDOC.md and IMPLEMENTATION.md
- Review test cases in src/tests/ for usage examples
