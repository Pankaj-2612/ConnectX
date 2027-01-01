# ConnectX — Real-Time Distributed Chat Application

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/ConnectX-Real--Time%20Communication-12B8A6?style=for-the-badge](https://img.shields.io/badge/ConnectX-Real--Time%20Communication-12B8A6?style=for-the-badge)" alt="ConnectX"/>
&#x20; \<img src="[https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge\&logo=next.js)" alt="Next.js"/>
&#x20; \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react)" alt="React"/>
&#x20; \<img src="[https://img.shields.io/badge/TypeScript-Strict-blue?style=for-the-badge&logo=typescript](https://img.shields.io/badge/TypeScript-Strict-blue?style=for-the-badge\&logo=typescript)" alt="TypeScript"/>
\</p>

\<p align="center">
&#x20; \<b>Connect. Communicate. Collaborate.\</b>
\</p>

\<p align="center">
&#x20; A modern, full-stack real-time messaging application built to deliver seamless communication through instant messaging, authentication, and audio/video calling.
\</p>

\<p align="center">
&#x20; \<a href="[https://connect-x-nine-ochre.vercel.app/](https://connect-x-nine-ochre.vercel.app/)">Live Application\</a> •
&#x20; \<a href="[https://github.com/Pankaj-2612/ConnectX](https://github.com/Pankaj-2612/ConnectX)">GitHub Repository\</a> •
&#x20; \<a href="#features">Features\</a> •
&#x20; \<a href="#architecture">Architecture\</a> •
&#x20; \<a href="#installation-and-setup">Installation\</a>
\</p>

---

## 🌐 Live Demo

**Try ConnectX:**
[https://connect-x-nine-ochre.vercel.app/](https://connect-x-nine-ochre.vercel.app/)

**Backend API:**
[https://connectx-backend-t9fc.onrender.com/](https://connectx-backend-t9fc.onrender.com/)

ConnectX is deployed using a distributed architecture with a separately hosted frontend, backend and database.

---

## 📌 Overview

**ConnectX** is a full-stack distributed chat application designed to provide a smooth, responsive and real-time communication experience.

The application combines modern frontend development, backend API engineering, database management, real-time event communication and WebRTC-based peer-to-peer calling.

Unlike a traditional static messaging interface, ConnectX establishes persistent real-time communication between users using Socket.IO and supports audio/video communication through WebRTC.

The project focuses on building a practical understanding of how modern communication platforms work, including authentication, API integration, real-time event handling, media communication and cloud deployment.

---

## ✨ Features

### 🔐 Authentication & Security

- Google OAuth authentication.
- GitHub OAuth authentication.
- Secure authentication flow using NextAuth.
- Backend JWT-based authentication.
- Protected backend API routes.
- Authenticated user sessions.
- Separation of frontend authentication and backend authorization.

### 💬 Real-Time Messaging

- Instant messaging using Socket.IO.
- One-to-one conversations.
- Real-time message delivery.
- Persistent message storage using MongoDB.
- Conversation-based message organization.
- Message editing and deletion.
- Real-time message synchronization.

### 🟢 User Presence & Communication

- Online/offline user status.
- Real-time typing indicators.
- Message read receipts.
- Socket-based conversation rooms.
- Real-time communication events.

### 📞 Audio & Video Calling

- Real-time audio calling.
- Real-time video calling.
- Incoming and outgoing calls.
- Accept and end call functionality.
- Camera and microphone access.
- Remote audio/video stream handling.
- Peer-to-peer media communication using WebRTC.
- Call event synchronization using Socket.IO.
- Call history integration.

### 📱 User Interface

- Modern WhatsApp-inspired interface.
- Responsive desktop and mobile layouts.
- Conversation sidebar.
- Dedicated chat interface.
- Chat header and message components.
- User avatars and profile information.
- Dedicated Calls and Updates sections.
- Interactive call interface.
- Dark navy and teal-inspired visual identity.

---

## 🛠️ Tech Stack

ConnectX uses a modern full-stack JavaScript and TypeScript ecosystem.

| Category                | Technologies                         |
| ----------------------- | ------------------------------------ |
| Frontend                | Next.js 16, React 19                 |
| Language                | TypeScript                           |
| Styling                 | Tailwind CSS 4                       |
| Backend                 | Node.js, Express.js                  |
| Database                | MongoDB Atlas                        |
| ODM                     | Mongoose                             |
| Real-Time Communication | Socket.IO                            |
| Audio/Video Calling     | WebRTC                               |
| Authentication          | NextAuth, Google OAuth, GitHub OAuth |
| Authorization           | JWT                                  |
| Media Storage           | Cloudinary                           |
| HTTP Client             | Axios                                |
| Deployment              | Vercel, Render                       |
| Version Control         | Git, GitHub                          |

---

## 🏗️ Architecture

ConnectX follows a distributed client-server architecture.

```mermaid
flowchart TD
    A[User / Browser]
    B[Next.js Frontend]
    C[Express.js Backend]
    D[MongoDB Atlas]
    E[Socket.IO Server]
    F[Google OAuth]
    G[GitHub OAuth]
    H[Cloudinary]
    I[WebRTC Peer Connection]

    A --> B
    B --> C
    B <--> E
    C <--> D
    C --> H
    B <--> F
    B <--> G
    A <--> I
```

### Architecture Components

**1. Frontend — Next.js**

- Handles the user interface and navigation.
- Manages authenticated user sessions.
- Communicates with backend APIs using Axios.
- Establishes real-time connections using Socket.IO.
- Manages local and remote media streams for calls.

**2. Backend — Express.js**

- Provides REST API endpoints.
- Handles authentication verification and authorization.
- Manages users, conversations and messages.
- Handles call-related events.
- Integrates with MongoDB and Cloudinary.

**3. Database — MongoDB Atlas**

- Stores user information.
- Stores conversation data.
- Stores messages and related information.
- Stores application data persistently.

**4. Real-Time Layer — Socket.IO**

- Maintains persistent client-server connections.
- Handles real-time message events.
- Manages conversation rooms.
- Synchronizes typing indicators and read receipts.
- Coordinates call signalling events.

**5. Calling Layer — WebRTC**

- Establishes peer-to-peer media connections.
- Handles audio and video tracks.
- Exchanges connection information through Socket.IO signalling.
- Supports real-time media communication between users.

---

## 📂 Project Structure

```text
ConnectX/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   └── auth/
│   │   │   ├── calls/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── updates/
│   │   │
│   │   ├── components/
│   │   │   └── chats/
│   │   │       ├── ChatLayout.tsx
│   │   │       ├── Sidebar.tsx
│   │   │       ├── ChatHeader.tsx
│   │   │       ├── MessageList.tsx
│   │   │       ├── MessageInput.tsx
│   │   │       └── MessageBubble.tsx
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.tsx
│   │   │
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   └── socket.ts
│   │   │
│   │   └── auth.ts
│   │
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts
│   │   │
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   ├── chat.controller.ts
│   │   │   ├── message.controller.ts
│   │   │   └── user.controller.ts
│   │   │
│   │   ├── middlewares/
│   │   │   └── authMiddleware.ts
│   │   │
│   │   ├── models/
│   │   │   ├── Conversation.ts
│   │   │   ├── Message.ts
│   │   │   └── User.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── chat.routes.ts
│   │   │   ├── message.routes.ts
│   │   │   ├── user.routes.ts
│   │   │   ├── status.routes.ts
│   │   │   └── call.routes.ts
│   │   │
│   │   ├── socket/
│   │   │   └── index.ts
│   │   │
│   │   ├── utils/
│   │   │   └── generateToken.ts
│   │   │
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

Follow these steps to run ConnectX locally.

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git
- MongoDB Atlas account
- Google OAuth credentials
- GitHub OAuth credentials
- Cloudinary account

### 1. Clone the Repository

```bash
git clone https://github.com/Pankaj-2612/ConnectX.git
```

Navigate into the project:

```bash
cd ConnectX
```

### 2. Configure the Backend

Navigate to the server directory:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the `server` directory.

Add the following environment variables:

```env
PORT=5000

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

AUTH_GOOGLE_ID=your_google_client_id

OAUTH_INTERNAL_SECRET=your_shared_oauth_internal_secret
```

Replace the placeholder values with your own credentials.

**Important:** Never commit your `.env` file or expose your credentials publicly.

Start the backend development server:

```bash
npm run dev
```

The backend will run on:

```text
http://localhost:5000
```

### 3. Configure the Frontend

Open another terminal and navigate to the client directory:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file inside the `client` directory.

Add the following variables:

```env
NEXTAUTH_URL=http://localhost:3000

AUTH_SECRET=your_auth_secret

AUTH_GOOGLE_ID=your_google_client_id
AUTH_GOOGLE_SECRET=your_google_client_secret

AUTH_GITHUB_ID=your_github_client_id
AUTH_GITHUB_SECRET=your_github_client_secret

BACKEND_API_URL=http://localhost:5000/api

OAUTH_INTERNAL_SECRET=your_shared_oauth_internal_secret
```

**Note:** The `OAUTH_INTERNAL_SECRET` must match the value configured in the backend.

### 4. Configure OAuth Providers

Create OAuth applications in:

- Google Cloud Console
- GitHub Developer Settings

For local Google authentication, configure this redirect URI:

```text
http://localhost:3000/api/auth/callback/google
```

For local GitHub authentication, configure:

```text
http://localhost:3000/api/auth/callback/github
```

Use the corresponding production callback URLs when configuring the deployed application.

### 5. Start the Frontend

Run:

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

You can now use ConnectX locally.

---

## 🚀 Deployment

ConnectX is deployed using the following infrastructure:

| Component     | Platform      |
| ------------- | ------------- |
| Frontend      | Vercel        |
| Backend       | Render        |
| Database      | MongoDB Atlas |
| Media Storage | Cloudinary    |
| Source Code   | GitHub        |

### Deployment URLs

**Frontend:**
[https://connect-x-nine-ochre.vercel.app/](https://connect-x-nine-ochre.vercel.app/)

**Backend:**
[https://connectx-backend-t9fc.onrender.com/](https://connectx-backend-t9fc.onrender.com/)

**Repository:**
[https://github.com/Pankaj-2612/ConnectX](https://github.com/Pankaj-2612/ConnectX)

For production deployment, configure the OAuth credentials, backend URL, database connection and shared authentication secrets in the respective hosting platform's environment settings.

---

## 🔄 Real-Time Communication Flow

### Messaging Flow

1. A user logs into ConnectX.
2. The frontend establishes an authenticated Socket.IO connection.
3. The user opens a conversation.
4. Messages are sent to the backend.
5. The backend stores messages in MongoDB.
6. Socket.IO broadcasts the appropriate real-time event.
7. The receiving user gets the updated conversation without refreshing the page.

### Audio/Video Calling Flow

1. The caller initiates an audio or video call.
2. Socket.IO sends the incoming call event to the receiver.
3. The receiver accepts or rejects the call.
4. The caller and receiver exchange WebRTC signalling information.
5. ICE candidates are exchanged.
6. WebRTC establishes the peer-to-peer media connection when network conditions permit.
7. Audio/video streams are transmitted between the participants.

---

## 🔒 Security Considerations

Security is an important part of the ConnectX architecture.

The application incorporates:

- OAuth-based authentication.
- JWT-based backend authorization.
- Protected API endpoints.
- Environment-based secret management.
- Backend verification of authenticated requests.
- Separation of authentication and application authorization.
- Restricted CORS origins.

Sensitive credentials such as database URIs, OAuth secrets, JWT secrets and Cloudinary API credentials must remain in environment variables and must never be committed to GitHub.

---

## 🧠 Engineering Concepts Demonstrated

This project provides practical implementation experience with:

- Full-stack application development.
- Client-server architecture.
- RESTful API development.
- Distributed application architecture.
- Real-time bidirectional communication.
- Socket.IO event-driven systems.
- WebRTC peer-to-peer communication.
- Authentication and authorization.
- MongoDB schema design and data persistence.
- OAuth integration.
- Cloud deployment.
- Environment configuration.
- Asynchronous programming.
- Frontend-backend integration.
- Responsive user interface development.

---

## 🔮 Future Improvements

The project can be extended with additional capabilities:

- Group conversations and group calling.
- TURN server integration for improved connectivity across restrictive networks.
- End-to-end encryption.
- Push notifications.
- Advanced message search.
- Improved media sharing and management.
- Message reactions and richer reply functionality.
- Enhanced privacy and account controls.
- Additional call reliability and connection diagnostics.

---

## 👨‍💻 Developer

**Pankaj Vaishnav**

B.Tech Student | Full-Stack Developer | Software Development Enthusiast

Interested in building scalable applications, distributed systems and real-world software solutions.

\<p>   \<a href="[https://github.com/Pankaj-2612](https://github.com/Pankaj-2612)">     \<img src="[https://img.shields.io/badge/GitHub-Pankaj--2612-181717?style=for-the-badge&logo=github](https://img.shields.io/badge/GitHub-Pankaj--2612-181717?style=for-the-badge\&logo=github)" alt="GitHub"/>   \</a> \</p>

---

## ⭐ Support

If you find ConnectX interesting, consider giving the repository a ⭐ on GitHub.

Your support and feedback are appreciated!

\<p align="center">
&#x20; \<b>ConnectX — Bringing Real-Time Communication Together.\</b>
\</p>
