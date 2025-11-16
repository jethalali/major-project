import React, { useEffect, useState } from "react";
import { auth, db } from "../firebase";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function Settings() {
  const [user, setUser] = useState(null);
  const [targetUsername, setTargetUsername] = useState("");
  const [relationshipType, setRelationshipType] = useState("parent"); // 'parent' or 'child'
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (userAuth) => {
      if (userAuth) {
        const userRef = doc(db, "users", userAuth.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setUser({ uid: userAuth.uid, ...snap.data() });
        }
      }
    });
    return unsub;
  }, []);

  const handleSendRequest = async () => {
    if (!user || !targetUsername.trim()) {
      setMessage("Please enter a username.");
      return;
    }

    // Search for target user
    const q = query(collection(db, "users"), where("userName", "==", targetUsername.trim()));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      setMessage("No user found with that username.");
      return;
    }

    const targetUser = querySnapshot.docs[0].data();
    const targetUid = targetUser.uid;

    // Prevent sending to self
    if (targetUid === user.uid) {
      setMessage("You cannot send a request to yourself.");
      return;
    }

    // Create a new request
    await addDoc(collection(db, "relationshipRequests"), {
      fromUid: user.uid,
      toUid: targetUid,
      fromUsername: user.userName,
      toUsername: targetUser.userName,
      type: relationshipType, // "parent" or "child"
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    setMessage(`Request sent to @${targetUser.userName} to be your ${relationshipType}.`);
    setTargetUsername("");
  };

  return (
    <div style={styles.container}>
      <h2>Relationship Settings</h2>

      {user ? (
        <>
          <p>Logged in as <strong>@{user.userName}</strong></p>

          <div style={styles.form}>
            <input
              type="text"
              placeholder="Enter username"
              value={targetUsername}
              onChange={(e) => setTargetUsername(e.target.value)}
              style={styles.input}
            />

            <select
              value={relationshipType}
              onChange={(e) => setRelationshipType(e.target.value)}
              style={styles.select}
            >
              <option value="parent">Request as Parent</option>
              <option value="child">Request as Child</option>
            </select>

            <button onClick={handleSendRequest} style={styles.button}>
              Send Request
            </button>
          </div>

          {message && <p style={styles.message}>{message}</p>}
        </>
      ) : (
        <p>Loading user info...</p>
      )}
    </div>
  );
}

// 🧱 Inline CSS
const styles = {
  container: {
    maxWidth: "400px",
    margin: "2rem auto",
    padding: "20px",
    borderRadius: "10px",
    background: "#fff",
    boxShadow: "0 0 10px rgba(0,0,0,0.1)",
    textAlign: "center",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginTop: "1rem",
  },
  input: {
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #ccc",
  },
  select: {
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #ccc",
  },
  button: {
    padding: "10px",
    backgroundColor: "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  message: {
    marginTop: "1rem",
    color: "green",
  },
};
