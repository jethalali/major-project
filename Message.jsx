import React, { useState, useEffect } from "react";
import { db, auth } from "../firebase";
import {
  collection,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";
import "./Message.css"; // 👈 link to the CSS below

const MessagesPage = () => {
    console.log("Rendering MessagesPage...");
    console.log("Current user:", auth.currentUser);    
  const [selectedUser, setSelectedUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const currentUser = auth.currentUser;

  // Fetch users
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "users"), (snapshot) => {
      const userList = snapshot.docs
        .map((doc) => ({ id: doc.id, ...doc.data() }))
        .filter((u) => u.uid !== currentUser.uid);
      setUsers(userList);
    });
    return () => unsub();
  }, [currentUser.uid]);

  // Load chat messages
  useEffect(() => {
    if (!selectedUser) return;
    const chatId =
      currentUser.uid > selectedUser.uid
        ? `${selectedUser.uid}_${currentUser.uid}`
        : `${currentUser.uid}_${selectedUser.uid}`;

    const q = query(
      collection(db, "messages", chatId, "messages"),
      orderBy("timestamp")
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((doc) => doc.data());
      setMessages(msgs);
    });

    return () => unsub();
  }, [selectedUser, currentUser.uid]);

  // Send a message
  const handleSend = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    const chatId =
      currentUser.uid > selectedUser.uid
        ? `${selectedUser.uid}_${currentUser.uid}`
        : `${currentUser.uid}_${selectedUser.uid}`;

    const chatDocRef = doc(db, "messages", chatId);
    const chatDoc = await getDoc(chatDocRef);

    if (!chatDoc.exists()) {
      await setDoc(chatDocRef, {
        users: [currentUser.uid, selectedUser.uid],
        createdAt: new Date().toISOString(),
      });
    }

    await addDoc(collection(chatDocRef, "messages"), {
      senderId: currentUser.uid,
      text: newMessage,
      timestamp: new Date(),
    });

    setNewMessage("");
  };

  return (
    <div className="messages-container">
      {/* Sidebar */}
      <div className="sidebar">
        <h2>Users</h2>
        {users.map((u) => (
          <div
            key={u.uid}
            onClick={() => setSelectedUser(u)}
            className={`user-item ${
              selectedUser?.uid === u.uid ? "active" : ""
            }`}
          >
            {u.name || u.userName}
          </div>
        ))}
      </div>

      {/* Chat Section */}
      <div className="chat-section">
        {selectedUser ? (
          <>
            <div className="chat-header">
              Chat with {selectedUser.name || selectedUser.userName}
            </div>
            <div className="chat-body">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`chat-message ${
                    m.senderId === currentUser.uid ? "sent" : "received"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <div className="chat-input">
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <button onClick={handleSend}>Send</button>
            </div>
          </>
        ) : (
          <div className="no-chat">Select a user to start chatting</div>
        )}
      </div>
    </div>
  );
};

export default MessagesPage;