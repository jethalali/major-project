import React, { useEffect, useState } from "react";
import { auth, db } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  deleteDoc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function Requests() {
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (userAuth) => {
      if (userAuth) {
        setUser(userAuth);
        await fetchRequests(userAuth.uid);
      }
    });
    return unsub;
  }, []);

  // ✅ Fetch incoming requests where current user is 'toUid'
  const fetchRequests = async (uid) => {
    const q = query(collection(db, "relationshipRequests"), where("toUid", "==", uid));
    const snapshot = await getDocs(q);

    const data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    setRequests(data);
  };

  // ✅ Accept Request
  const handleAccept = async (request) => {
    try {
      const fromRef = doc(db, "users", request.fromUid);
      const toRef = doc(db, "users", request.toUid);

      if (request.type === "parent") {
        // The sender wants the receiver to be their parent
        await updateDoc(fromRef, { linkedParentId: request.toUid, role: "child" });
        await updateDoc(toRef, { linkedChildId: request.fromUid, role: "parent" });
      } else {
        // The sender wants the receiver to be their child
        await updateDoc(fromRef, { linkedChildId: request.toUid, role: "parent" });
        await updateDoc(toRef, { linkedParentId: request.fromUid, role: "child" });
      }

      // Mark request as accepted (or delete it)
      const reqRef = doc(db, "relationshipRequests", request.id);
      await updateDoc(reqRef, { status: "accepted" });

      setMessage(`Accepted request from @${request.fromUsername}`);
      await fetchRequests(user.uid);
    } catch (err) {
      console.error(err);
      setMessage("Error accepting request.");
    }
  };

  // ✅ Decline Request
  const handleDecline = async (requestId) => {
    try {
      await deleteDoc(doc(db, "relationshipRequests", requestId));
      setMessage("Request declined.");
      await fetchRequests(user.uid);
    } catch (err) {
      console.error(err);
      setMessage("Error declining request.");
    }
  };

  return (
    <div style={styles.container}>
      <h2>Incoming Relationship Requests</h2>

      {message && <p style={styles.message}>{message}</p>}

      {requests.length === 0 ? (
        <p>No pending requests.</p>
      ) : (
        requests.map((req) => (
          <div key={req.id} style={styles.card}>
            <p>
              <strong>@{req.fromUsername}</strong> sent you a request to be their{" "}
              <strong>{req.type === "parent" ? "Parent" : "Child"}</strong>.
            </p>

            <div style={styles.actions}>
              <button style={styles.acceptBtn} onClick={() => handleAccept(req)}>
                Accept
              </button>
              <button style={styles.declineBtn} onClick={() => handleDecline(req.id)}>
                Decline
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "500px",
    margin: "2rem auto",
    padding: "20px",
    borderRadius: "10px",
    background: "#fff",
    boxShadow: "0 0 10px rgba(0,0,0,0.1)",
  },
  card: {
    background: "#f9f9f9",
    padding: "15px",
    borderRadius: "8px",
    marginBottom: "10px",
  },
  actions: {
    display: "flex",
    gap: "10px",
    marginTop: "10px",
  },
  acceptBtn: {
    backgroundColor: "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: "5px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  declineBtn: {
    backgroundColor: "#f44336",
    color: "white",
    border: "none",
    borderRadius: "5px",
    padding: "8px 12px",
    cursor: "pointer",
  },
  message: {
    color: "green",
    marginBottom: "1rem",
  },
};
