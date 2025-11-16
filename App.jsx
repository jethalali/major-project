import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { auth, db } from "./firebase";
import { doc, getDoc } from "firebase/firestore"; 
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Settings from "./pages/Settings";
import Requests from "./pages/Requests";
import MessagesPage from "./pages/Message";
import ParentDashboard from "./pages/Dashboard";

export default function App() {
  const [childId, setChildId] = useState(null);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (userAuth) => {
      if (userAuth) {
        // fetch user profile
        const userRef = doc(db, "users", userAuth.uid);
        const snap = await getDoc(userRef);

        if (snap.exists()) {
          const data = snap.data();
          setChildId(data.linkedChildId || null); 
          // this will be used by parent dashboard
        }
      } else {
        setChildId(null);
      }
    });
    return () => unsub();
  }, []);
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/requests" element={<Requests />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/parent-dashboard" element={<ParentDashboard childId={childId}/>} />
      </Routes>
    </Router>
  );
}
