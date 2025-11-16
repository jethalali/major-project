import React, { useState } from "react";
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import {generateUniqueUsername} from "../utils/firebaseHelpers";
import "./Login.css";
export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;
      const username=await generateUniqueUsername(email.split("@")[0]);
      
      await setDoc(doc(db, "users", user.uid), {
        createdAt: new Date().toISOString(),
        uid: user.uid,
        name,
        email,
        role: "user", // base role
        safeMode: true,
        linkedParentId: null,
        linkedChildId: null,
        userName: username,
      });

      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <h1 className="website-title">SafeConnect</h1>
        <form className="login-form" onSubmit={handleRegister}>
          <h2 className="form-title">Register</h2>
        <input
          type="text"
          placeholder="Name"
          className="input-field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="Email"
          className="input-field"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          className="input-field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="error-text">{error}</p>}
        <button
          type="submit"
          className="btn primary-btn"
        >
          Register
        </button>
        <p className="register-text">
          Already have an account?{" "}
          <a href="/login" className="register-link">
            Login
          </a>
        </p>
      </form>
      </div>
    </div>
  );
}