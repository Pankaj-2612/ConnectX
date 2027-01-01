# 💬 CONNECTX

## 🚀 Real-Time Distributed Chat Application

\<p align="center">   \<img src="[https://img.shields.io/badge/ConnectX-Real--Time%20Communication-12B8A6?style=for-the-badge](https://img.shields.io/badge/ConnectX-Real--Time%20Communication-12B8A6?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge\&logo=next.js)" />   \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react)" />   \<img src="[https://img.shields.io/badge/TypeScript-Blue-3178C6?style=for-the-badge&logo=typescript](https://img.shields.io/badge/TypeScript-Blue-3178C6?style=for-the-badge\&logo=typescript)" /> \</p>

\<p align="center">   \<b>Connect. Communicate. Collaborate.\</b> \</p>

\<p align="center">
&#x20; A modern, full-stack real-time messaging platform featuring instant messaging, social authentication, and peer-to-peer audio/video calling.
\</p>

---

## 🚀 Overview

**ConnectX** is a fully responsive, full-stack distributed chat application inspired by modern communication platforms like WhatsApp.

The platform allows users to communicate in real time through instant messaging and audio/video calls. Users can authenticate using social login providers, connect with other users, exchange messages and initiate calls directly through the application.

The application is built using Next.js, Node.js, Express.js and MongoDB, with Socket.IO handling real-time communication and WebRTC enabling peer-to-peer audio/video calling.

ConnectX includes:

- Google and GitHub Authentication
- Real-Time One-to-One Messaging
- Audio Calling
- Video Calling
- Online/Offline User Status
- Typing Indicators
- Message Read Receipts
- Message Editing and Deletion
- Call History
- MongoDB Database Integration
- Responsive Mobile and Desktop UI
- Cloud-Based Deployment

The project is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Media Storage:** Cloudinary

🌐 **Live Application:**
[https://connect-x-nine-ochre.vercel.app/](https://connect-x-nine-ochre.vercel.app/)

---

## ✨ Features

### 🔐 Social Authentication

Users can securely sign in using social authentication providers.

**Supported Authentication Providers:**

- Google ✅
- GitHub ✅

Authentication is implemented using NextAuth, while the backend uses JWT-based authentication and authorization to protect application APIs.

Features include:

- Social login integration.
- Authenticated user sessions.
- Backend token verification.
- Protected API endpoints.
- User identity synchronization between frontend and backend.

### 👤 User Management

After authentication, users can:

- Access their personal account.
- View other registered users.
- Start conversations with other users.
- View user profile information.
- Access profile avatars from supported authentication providers.
- See online/offline availability.

User information is stored persistently in MongoDB Atlas.

### 💬 Real-Time Messaging

ConnectX provides real-time one-to-one messaging using Socket.IO.

Users can:

- Send and receive messages instantly.
- Open individual conversations.
- View conversation history.
- Edit sent messages.
- Delete messages.
- Receive messages without refreshing the page.
- Maintain persistent conversations.

All messages are stored in MongoDB, allowing conversation data to remain available across sessions.

### 🟢 Online Status & Typing Indicators

The application includes real-time communication indicators.

Features include:

- Online/offline user status.
- Real-time typing indicators.
- Message read receipts.
- Conversation-based Socket.IO rooms.
- Real-time synchronization between connected users.

These features help create a more interactive messaging experience.

### 📞 Audio & Video Calling

ConnectX includes real-time audio and video calling using WebRTC.

Users can:

- Initiate audio calls.
- Initiate video calls.
- Receive incoming calls.
- Accept incoming calls.
- End ongoing calls.
- Access camera and microphone.
- Receive remote audio and video streams.
- Communicate through peer-to-peer media connections.

**Technologies Used:**

- WebRTC for peer-to-peer media communication.
- Socket.IO for call signalling.
- Browser MediaDevices API for camera and microphone access.

The calling implementation supports communication across different networks when network conditions permit.

### 📋 Call History

The application includes call-related functionality and call history integration.

Users can access call information such as:

- Incoming calls.
- Outgoing calls.
- Call types.
- Call status.
- Call information associated with conversations.

### 📱 Fully Responsive Design

ConnectX is designed to provide a consistent experience across different screen sizes.

The interface is optimized for:

- 📱 Mobile Devices
- 📲 Tablets
- 💻 Laptops
- 🖥️ Desktop Screens

The mobile interface provides a dedicated conversation view, while the desktop interface uses a sidebar and chat panel layout.

### 🎨 Modern User Interface

The application features a modern, WhatsApp-inspired interface with its own visual identity.

Design highlights include:

- Modern navy and teal color scheme.
- Clean conversation sidebar.
- Interactive chat interface.
- Message bubbles.
- User avatars.
- Responsive navigation.
- Dedicated Calls and Updates sections.
- Smooth interface interactions.

---

## 🛠️ Tech Stack

ConnectX uses modern technologies for frontend development, backend engineering, database management and real-time communication.

| Technology     | Usage                          |
| -------------- | ------------------------------ |
| Next.js 16     | Frontend Framework             |
| React 19       | UI Library                     |
| TypeScript     | Programming Language           |
| Tailwind CSS 4 | Styling                        |
| Node.js        | Backend Runtime                |
| Express.js     | Backend Framework              |
| MongoDB Atlas  | Cloud Database                 |
| Mongoose       | Database ODM                   |
| Socket.IO      | Real-Time Communication        |
| WebRTC         | Audio & Video Calling          |
| NextAuth       | Social Authentication          |
| JWT            | Authentication & Authorization |
| Cloudinary     | Media Storage                  |
| Axios          | API Requests                   |
| Vercel         | Frontend Deployment            |
| Render         | Backend Deployment             |
| Git & GitHub   | Version Control                |

---

## 🏗️ Application Architecture

ConnectX follows a distributed client-server architecture.

The application consists of three major components:

**1. Frontend**

Built using Next.js and React, responsible for:

- User interface.
- Authentication flow.
- Chat interface.
- API integration.
- Real-time socket connections.
- Audio/video calling interface.

**2. Backend**

Built using Node.js and Express.js, responsible for:

- REST API development.
- User authentication verification.
- Conversation management.
- Message management.
- Call-related operations.
- Database communication.

**3. Database**

MongoDB Atlas is used for:

- User information.
- Conversations.
- Messages.
- Call-related application data.

Socket.IO enables real-time communication between connected clients and the backend server, while WebRTC handles peer-to-peer media communication.

---

## 📂 Project Structure

```text
ConnectX/
│
├── client/
│   ├── public/
│   │
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   └── auth/
│   │   │   │       └── [...nextauth]/
│   │   │   │           └── route.ts
│   │   │   │
│   │   │   ├── calls/
│   │   │   │   └── page.tsx
│   │   │   │
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── updates/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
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

## 📖 Folder Description

| Folder/File          | Description                                 |
| -------------------- | ------------------------------------------- |
| `client/`            | Next.js frontend application                |
| `client/src/app/`    | Application pages and routing               |
| `app/api/auth/`      | NextAuth authentication API                 |
| `components/chats/`  | Reusable chat interface components          |
| `ChatLayout.tsx`     | Main chat interface and communication logic |
| `Sidebar.tsx`        | Conversation and navigation sidebar         |
| `ChatHeader.tsx`     | Chat header and user information            |
| `MessageList.tsx`    | Displays conversation messages              |
| `MessageInput.tsx`   | Message input and sending interface         |
| `MessageBubble.tsx`  | Individual message UI                       |
| `context/`           | Authentication context                      |
| `services/api.ts`    | Backend API configuration                   |
| `services/socket.ts` | Socket.IO client configuration              |
| `server/`            | Express.js backend application              |
| `controllers/`       | Backend business logic                      |
| `middlewares/`       | Authentication and request middleware       |
| `models/`            | MongoDB database models                     |
| `routes/`            | Backend API routes                          |
| `socket/`            | Socket.IO event handling                    |
| `utils/`             | Helper functions and utilities              |
| `config/db.ts`       | MongoDB database connection                 |
| `server.ts`          | Backend server entry point                  |

---

## ⚙️ Installation and Setup

Follow these steps to run ConnectX locally.

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/Pankaj-2612/ConnectX.git
```

### 2️⃣ Navigate to Project Folder

```bash
cd ConnectX
```

### 3️⃣ Configure the Backend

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

Replace the placeholder values with your actual credentials.

Start the backend:

```bash
npm run dev
```

The backend will run on:

```text
http://localhost:5000
```

### 4️⃣ Configure the Frontend

Open another terminal and navigate to the client directory:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file inside the `client` directory.

Add the following environment variables:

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

**Important:** The `OAUTH_INTERNAL_SECRET` must match the secret configured in the backend.

### 5️⃣ Configure OAuth Providers

Create OAuth applications using:

- Google Cloud Console
- GitHub Developer Settings

Configure the local callback URLs.

**Google:**

```text
http://localhost:3000/api/auth/callback/google
```

**GitHub:**

```text
http://localhost:3000/api/auth/callback/github
```

Add the corresponding production callback URLs when deploying.

### 6️⃣ Start the Frontend

Run:

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

🎉 ConnectX is now running locally!

---

## 🔐 Authentication Flow

### Step 1

User opens the ConnectX application.

### Step 2

User selects a social authentication provider:

- Google
- GitHub

### Step 3

NextAuth handles the OAuth authentication process.

### Step 4

The authenticated identity is exchanged with the backend.

### Step 5

The backend verifies the authentication information and issues an application JWT.

### Step 6

The frontend uses the authenticated session to access protected backend APIs.

---

## 💬 Real-Time Messaging Flow

1. User logs into ConnectX.
2. Socket.IO establishes a real-time connection.
3. User selects another registered user.
4. A conversation is opened or created.
5. User sends a message.
6. Backend processes and stores the message in MongoDB.
7. Socket.IO delivers the real-time event.
8. The receiving user gets the message instantly.

---

## 📞 Audio & Video Calling Flow

1. Caller initiates an audio or video call.
2. Socket.IO sends an incoming call notification.
3. Receiver gets the incoming call.
4. Receiver accepts the call.
5. Both users exchange WebRTC signalling information.
6. ICE candidates are exchanged.
7. WebRTC establishes a peer-to-peer media connection when network conditions permit.
8. Audio and video streams are transmitted between the users.
9. Either user can end the call.

---

## 💾 Database Integration

ConnectX uses MongoDB Atlas as its cloud database.

The application uses Mongoose to define schemas and interact with the database.

### Users Collection

Stores information such as:

- User ID.
- Username and profile information.
- Email identity.
- Authentication provider information.
- Profile avatar.

### Conversations Collection

Stores:

- Conversation ID.
- Participating users.
- Conversation-related information.
- Last message information.

### Messages Collection

Stores:

- Message ID.
- Sender information.
- Conversation reference.
- Message content.
- Message timestamps.
- Message status and related metadata.

The database provides persistent storage for user and messaging information across sessions.

---

## 🚀 Deployment

ConnectX is deployed using cloud-based infrastructure.

| Component     | Platform      |
| ------------- | ------------- |
| Frontend      | Vercel        |
| Backend       | Render        |
| Database      | MongoDB Atlas |
| Media Storage | Cloudinary    |
| Source Code   | GitHub        |

### 🌐 Live Application

**Frontend:**

[https://connect-x-nine-ochre.vercel.app/](https://connect-x-nine-ochre.vercel.app/)

**Backend:**

[https://connectx-backend-t9fc.onrender.com/](https://connectx-backend-t9fc.onrender.com/)

**GitHub Repository:**

[https://github.com/Pankaj-2612/ConnectX](https://github.com/Pankaj-2612/ConnectX)

The frontend communicates with the separately deployed Express backend, while MongoDB Atlas handles persistent data storage.

---

## 🎯 Key Concepts Used

This project demonstrates practical knowledge of:

- Full-Stack Web Development.
- Distributed Client-Server Architecture.
- Next.js App Router.
- REST API Development.
- OAuth Authentication.
- JWT Authentication and Authorization.
- MongoDB Database Integration.
- Mongoose Data Modeling.
- Real-Time Communication.
- Socket.IO Event Handling.
- WebRTC Peer-to-Peer Communication.
- Audio and Video Streaming.
- Asynchronous JavaScript.
- React Hooks and State Management.
- Responsive UI Development.
- Cloud Deployment.
- Environment Variable Management.

---

## 🔮 Future Improvements

Potential future enhancements include:

- 👥 Group Conversations.
- 📞 Group Audio and Video Calling.
- 🔒 End-to-End Message Encryption.
- 🔔 Push Notifications.
- 🔎 Advanced Message Search.
- 📎 Enhanced Media Sharing.
- ❤️ Message Reactions.
- ↩️ Reply and Forward Messages.
- 🌙 Dark Mode Customization.
- 🔐 Advanced Privacy Controls.
- 📡 TURN Server Integration for improved calling reliability.
- 📊 Enhanced Call Analytics.

---

## 🤝 Contributing

Contributions and suggestions are welcome!

### Steps to Contribute

1. Fork the repository.
2. Create a new feature branch.
3. Make your changes.
4. Commit your changes.
5. Push the branch.
6. Open a Pull Request.

---

## 👨‍💻 Author

**Pankaj Swami**

B.Tech Student | Full-Stack Developer | Software Development Enthusiast

GitHub: [Pankaj-2612](https://github.com/Pankaj-2612)

Project Repository: [ConnectX](https://github.com/Pankaj-2612/ConnectX)

Feel free to explore the project, share feedback and suggest improvements.

---

## 📜 License

This project was developed for educational purposes and to demonstrate full-stack development, real-time communication and distributed application architecture.

---

## ⭐ Support

If you find ConnectX interesting, consider giving the repository a ⭐ on GitHub!

Your support and feedback are appreciated.

\<p align="center">
&#x20; \<b>💬 ConnectX — Bringing People Together Through Real-Time Communication.\</b>
\</p>

\<p align="center">
&#x20; Made with ❤️ using Next.js, Node.js, Socket.IO and WebRTC.
\</p>
