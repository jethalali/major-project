import React, { useState } from "react";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, db } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { doc, setDoc, getDoc } from "firebase/firestore"; 
import {generateUniqueUsername} from "../utils/firebaseHelpers";
import "./Login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/");
    } catch (err) {
      setError("Invalid credentials. Try again.");
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if user already exists in Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      const username=await generateUniqueUsername(email.split("@")[0]);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          name: user.displayName,
          userName: username,
          email: user.email,
          role: "user",
          createdAt: new Date().toISOString(),
          safeMode: true,
          linkedParentId: null,
          linkedChildId: null,
        });
      }

      navigate("/");
    } catch (err) {
        console.error("Google Sign-In Error:", err);
        setError(err.message || "Google sign-in failed. Try again.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <h1 className="website-title">SafeConnect</h1>
        <form className="login-form" onSubmit={handleLogin}>
          <h2 className="form-title">Welcome Back</h2>

          <input
            type="email"
            placeholder="Enter your email"
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Enter your password"
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn primary-btn">Login</button>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="btn google-btn"
          >
            Sign in with Google
          </button>

          <p className="register-text">
            Don’t have an account?{" "}
            <a href="/register" className="register-link">
              Register
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
