# TaskMaster API Documentation

Complete REST API reference for TaskMaster Collaborative Task Tracking System.

## Base URL

```
http://localhost:5000/api
```

---

## Authentication Endpoints

### Register User
Create a new user account.

```http
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890"
}
```

**Response (201)**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "teams": []
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

---

### Login User
Authenticate with existing credentials.

```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Logged in successfully",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "teams": []
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

---

### Get User Profile
Retrieve authenticated user's profile.

```http
GET /auth/profile
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "avatar": null,
    "bio": "Product Manager",
    "teams": []
  }
}
```

---

### Update User Profile
Update profile information.

```http
PUT /auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Jane Doe",
  "phone": "+1234567890",
  "bio": "Product Manager",
  "avatar": "https://example.com/avatar.jpg"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Jane Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "avatar": "https://example.com/avatar.jpg",
    "bio": "Product Manager"
  }
}
```

---

### Change Password
Change user password with old password verification.

```http
PUT /auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "oldPassword": "password123",
  "newPassword": "newpassword123"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

## Task Endpoints

### Create Task
Create a new task with optional AI-generated description.

```http
POST /tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Implement authentication",
  "description": "Set up JWT authentication",
  "dueDate": "2026-03-15",
  "priority": "high",
  "assignedTo": "507f1f77bcf86cd799439012",
  "team": "507f1f77bcf86cd799439013",
  "generateDescription": false
}
```

**Response (201)**
```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439014",
    "title": "Implement authentication",
    "description": "Set up JWT authentication",
    "dueDate": "2026-03-15T00:00:00.000Z",
    "priority": "high",
    "status": "open",
    "creator": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "assignedTo": {
      "_id": "507f1f77bcf86cd799439012",
      "name": "Jane Doe",
      "email": "jane@example.com"
    },
    "team": {
      "_id": "507f1f77bcf86cd799439013",
      "name": "Development Team"
    },
    "comments": [],
    "attachments": [],
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z"
  }
}
```

---

### Get All Tasks
Retrieve tasks with advanced filtering, searching, sorting, and pagination.

```http
GET /tasks?status=open&priority=high&search=auth&sortBy=-createdAt&page=1&limit=10
Authorization: Bearer <token>
```

**Query Parameters:**
| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `status` | string | Filter by status | `open`, `in-progress`, `completed` |
| `priority` | string | Filter by priority | `low`, `medium`, `high` |
| `assignedTo` | string | Filter by assignee ID | `507f1f77bcf86cd799439012` |
| `team` | string | Filter by team ID | `507f1f77bcf86cd799439013` |
| `search` | string | Search title & description | `authentication` |
| `sortBy` | string | Sort fields (prefix `-` for desc) | `-createdAt`, `priority,title` |
| `page` | number | Page number | `1` |
| `limit` | number | Items per page | `10` |

**Response (200)**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439014",
      "title": "Implement authentication",
      "status": "open",
      "priority": "high",
      "dueDate": "2026-03-15T00:00:00.000Z",
      "creator": { ... },
      "assignedTo": { ... },
      "team": { ... }
    }
  ],
  "pagination": {
    "total": 25,
    "pages": 3,
    "currentPage": 1,
    "pageSize": 10
  }
}
```

---

### Get Task by ID
Retrieve a single task with all details.

```http
GET /tasks/:id
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439014",
    "title": "Implement authentication",
    "description": "Set up JWT authentication",
    "dueDate": "2026-03-15T00:00:00.000Z",
    "priority": "high",
    "status": "open",
    "creator": { ... },
    "assignedTo": { ... },
    "team": { ... },
    "comments": [
      {
        "_id": "507f1f77bcf86cd799439015",
        "text": "This is a comment",
        "author": { ... },
        "createdAt": "2026-02-28T10:00:00.000Z"
      }
    ],
    "attachments": [ ... ],
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z"
  }
}
```

---

### Update Task
Update task details (creator or assignee only).

```http
PUT /tasks/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated title",
  "status": "in-progress",
  "priority": "medium",
  "dueDate": "2026-03-20",
  "assignedTo": "507f1f77bcf86cd799439012"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Task updated successfully",
  "data": { ... }
}
```

---

### Delete Task
Delete a task and cascade delete comments/attachments (creator only).

```http
DELETE /tasks/:id
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "message": "Task deleted successfully"
}
```

---

### Add Comment to Task
Add a comment to a task.

```http
POST /tasks/:id/comments
Authorization: Bearer <token>
Content-Type: application/json

{
  "text": "Great progress on this task!"
}
```

**Response (201)**
```json
{
  "success": true,
  "message": "Comment added successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439015",
    "text": "Great progress on this task!",
    "author": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "task": "507f1f77bcf86cd799439014",
    "createdAt": "2026-02-28T10:00:00.000Z"
  }
}
```

---

### Get Comments for Task
Retrieve all comments for a task.

```http
GET /tasks/:id/comments
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439015",
      "text": "Great progress on this task!",
      "author": { ... },
      "createdAt": "2026-02-28T10:00:00.000Z"
    }
  ]
}
```

---

### Delete Comment
Delete a comment (author only).

```http
DELETE /tasks/:id/comments/:commentId
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "message": "Comment deleted successfully"
}
```

---

### Upload Attachment
Upload a file attachment to a task.

```http
POST /tasks/:id/attachments
Authorization: Bearer <token>
Content-Type: multipart/form-data

[file]: <binary-file-data>
```

**Allowed File Types:**
- PDF
- Images (JPEG, PNG, GIF)
- Documents (DOC, DOCX)
- Spreadsheets (XLS, XLSX)
- Text (TXT, CSV)

**Max File Size:** 5MB (configurable)

**Response (201)**
```json
{
  "success": true,
  "message": "Attachment uploaded successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439016",
    "filename": "document.pdf",
    "filepath": "./uploads/document-1234567890-userid.pdf",
    "mimetype": "application/pdf",
    "size": 245678,
    "uploadedBy": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com"
    },
    "task": "507f1f77bcf86cd799439014",
    "createdAt": "2026-02-28T10:00:00.000Z"
  }
}
```

---

### Get Attachments for Task
Retrieve all attachments for a task.

```http
GET /tasks/:id/attachments
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439016",
      "filename": "document.pdf",
      "mimetype": "application/pdf",
      "size": 245678,
      "uploadedBy": { ... },
      "createdAt": "2026-02-28T10:00:00.000Z"
    }
  ]
}
```

---

### Delete Attachment
Delete an attachment (uploader only).

```http
DELETE /tasks/:id/attachments/:attachmentId
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "message": "Attachment deleted successfully"
}
```

---

## Team Endpoints

### Create Team
Create a new team.

```http
POST /teams
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Development Team",
  "description": "Backend development team"
}
```

**Response (201)**
```json
{
  "success": true,
  "message": "Team created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "name": "Development Team",
    "description": "Backend development team",
    "creator": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe"
    },
    "members": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "John Doe",
        "email": "john@example.com"
      }
    ],
    "createdAt": "2026-02-28T10:00:00.000Z"
  }
}
```

---

### Get All Teams
Retrieve all teams in the system.

```http
GET /teams
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "name": "Development Team",
      "description": "Backend development team",
      "creator": { ... },
      "members": [ ... ]
    }
  ]
}
```

---

### Get My Teams
Retrieve only teams the user is member of.

```http
GET /teams/my-teams
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "name": "Development Team",
      "creator": { ... },
      "members": [ ... ]
    }
  ]
}
```

---

### Get Team by ID
Retrieve a single team with members.

```http
GET /teams/:id
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "name": "Development Team",
    "description": "Backend development team",
    "creator": { ... },
    "members": [ ... ]
  }
}
```

---

### Update Team
Update team details (creator only).

```http
PUT /teams/:teamId
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Backend Team",
  "description": "Updated description"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Team updated successfully",
  "data": { ... }
}
```

---

### Delete Team
Delete a team and cascade delete tasks (creator only).

```http
DELETE /teams/:teamId
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "message": "Team deleted successfully"
}
```

---

### Join Team
Join an existing team.

```http
POST /teams/join
Authorization: Bearer <token>
Content-Type: application/json

{
  "teamId": "507f1f77bcf86cd799439013"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Joined team successfully",
  "data": { ... }
}
```

---

### Leave Team
Leave a team (cannot leave if creator).

```http
DELETE /teams/:teamId/leave
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "message": "Left team successfully"
}
```

---

### Add Team Member
Add a member to team (creator only).

```http
POST /teams/:teamId/members
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": "507f1f77bcf86cd799439012"
}
```

**Response (200)**
```json
{
  "success": true,
  "message": "Member added successfully",
  "data": { ... }
}
```

---

### Remove Team Member
Remove a member from team (creator only).

```http
DELETE /teams/:teamId/members/:userId
Authorization: Bearer <token>
```

**Response (200)**
```json
{
  "success": true,
  "message": "Member removed successfully"
}
```

---

### Get Team Tasks
Retrieve all tasks for a team (members only).

```http
GET /teams/:teamId/tasks?status=open&search=auth
Authorization: Bearer <token>
```

**Query Parameters:**
- `status`: Filter by status
- `priority`: Filter by priority
- `assignedTo`: Filter by assignee
- `search`: Search in title and description

**Response (200)**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439014",
      "title": "Team Task",
      "status": "open",
      "priority": "high",
      "creator": { ... },
      "assignedTo": { ... },
      "team": { ... }
    }
  ]
}
```

---

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

**Common Status Codes:**
| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 500 | Internal Server Error |

---

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <jwt-token>
```

Tokens are obtained from the login or register endpoints and expire after 7 days.

---

## Rate Limiting

Currently, no rate limiting is implemented. This is recommended for production use.

---

## Pagination

Paginated endpoints support the following query parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

Response includes pagination metadata:
```json
{
  "pagination": {
    "total": 50,
    "pages": 5,
    "currentPage": 1,
    "pageSize": 10
  }
}
```

---

## Sorting

Most endpoints support sorting via the `sortBy` parameter:

```
GET /api/tasks?sortBy=-createdAt,priority
```

- Prefix with `-` for descending order
- Separate multiple fields with commas
- Default sort is by `createdAt` descending

---

**Last Updated**: February 28, 2026
