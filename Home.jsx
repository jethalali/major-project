import React, { useEffect, useState } from "react";
import { auth, db } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, addDoc, getDocs, query, orderBy, doc, getDoc, updateDoc, deleteDoc, Timestamp } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { FaHome, FaUserCircle, FaCog, FaEnvelope, FaHeart, FaComment, FaShare, FaBell, FaSignOutAlt } from "react-icons/fa";
import CommentsModal from "./CommentsModal";
import "./Home.css";
import axios from "axios";

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState("");
  const [userData, setUserData] = useState(null); //change
  const navigate = useNavigate();
  const [editingPostId, setEditingPostId] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [safeMode, setSafeMode] = useState(true);

  //Check if user is logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser){
        setUser(currentUser);
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if(userDoc.exists()){
          setUserData(userDoc.data());
          setSafeMode(userDoc.data().safeMode);
        }else{
          setUserData(null);
        }
      }
      else {navigate("/login");} // Redirect if not logged in
    });

    return () => unsubscribe();
  }, [navigate]);

  // ✅ Fetch posts from Firestore
  useEffect(() => {
    const fetchPosts = async () => {
      const postsRef = collection(db, "posts");
      const q = query(postsRef, orderBy("createdAt", "desc"));
      const snapshot = await getDocs(q);

      let postsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      if (safeMode) {
        postsData = postsData.filter((p) => p.label !== "hate");
      }
      
      setPosts(postsData);
    };

    fetchPosts();
  }, [safeMode]);

  // ✅ Create new post
  const handlePost = async () => {
    if (!newPost.trim()) return;
    if (!user) return alert("Please login to post.");
    const response = await axios.post("http://localhost:8000/analyze_text", {
      text: newPost,
    });
    const label = response.data.label;
    const score = response.data.score;
    if(label=="hate"){
      alert("Please be respectful and avoid hate speech.");
    }
    try {
      const postsRef = collection(db, "posts");
      await addDoc(postsRef, {
        uid: user.uid,
        content: newPost,
        createdAt: new Date().toISOString(),
        likes: 0,
        comments: 0,
        shares: 0,
        authorName: userData.name || "Anonymous",
        authorUsername: userData.userName,
        label: label,
        score: score,
      });

      setNewPost("");
      window.location.reload(); // reload for simplicity; later you can just append the new post
    } catch (err) {
      console.error("Error posting:", err);
    }
  };
  // Edit post
  const handleEdit = (post) => {
    setEditingPostId(post.id);
    setEditContent(post.content);
  };
  // Save edited post
  const handleSaveEdit = async (id) => {
    try {
      const response = await axios.post("http://localhost:8000/analyze_text", {
        text: editContent,
      });
      const label = response.data.label;
      const score = response.data.score;
      const postRef = doc(db, "posts", id);
      await updateDoc(postRef, {
        content: editContent,
        label: label,
        score: score,
        editedAt: new Date().toISOString(),
      });

      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, content: editContent } : p))
      );
      setEditingPostId(null);
      setEditContent("");
    }catch(err) {
      console.error("Error updating post:", err);
    }
  };
  //Delete post
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
  
    try {
      await deleteDoc(doc(db, "posts", id));
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Error deleting post:", err);
    }
  };
  // Toggle comments section
  const handleOpenComments = (post) => {
    setSelectedPost(post);
    setIsCommentsOpen(true);
  };
  // ✅ Logout
  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };
  // Toggle Safe Mode
  const toggleSafeMode = async () => {
    if (!user) return;
  
    const newValue = !safeMode;
    setSafeMode(newValue);
  
    const userRef = doc(db, "users", user.uid);
    await updateDoc(userRef, { safeMode: newValue });
    
    try {
      await addDoc(collection(db, "safeModeLogs"), {
        userId: user.uid,
        action: newValue ? "turned_on" : "turned_off",
        timestamp: Timestamp.now(),
      });
    
      console.log("LOG ADDED SUCCESSFULLY");
    
      } catch (err) {
        console.error("FAILED TO ADD LOG:", err);
      }
    
    // Refilter posts when toggled
    setPosts((prev) =>
      newValue ? prev.filter((p) => p.label !== "hate") : prev
    );
  };
  
  return (
    <div className="home-container">
      {/* Left Sidebar */}
      <aside className="sidebar-left">
        <h2 className="app-logo">SafeConnect</h2>
        <nav className="nav-menu">
          <a href="/" className="nav-item active"><FaHome /> Home</a>
          <a href="/notification" className="nav-item"><FaBell /> Notifications</a>
          <a href="/profile" className="nav-item"><FaUserCircle /> Profile</a>
          <a href="/messages" className="nav-item"><FaEnvelope /> Messages</a>
          <a href="/settings" className="nav-item"><FaCog /> Settings</a>
          <a href="/requests" className="nav-item"><FaUserCircle /> Requests</a>
        </nav>
        <button onClick={handleLogout} className="logout-btn">
          <FaSignOutAlt /> Logout
        </button>
      </aside>

      {/* Feed Section */}
      <main className="feed-section">
        <div className="safe-mode-toggle">
          <label className="switch">
            <input type="checkbox" checked={safeMode} onChange={toggleSafeMode} />
            <span className="slider"></span>
          </label>
          <span className="safe-mode-text">Safe Mode {safeMode ? "ON" : "OFF"}</span>
        </div>
        <div className="create-post">
          <textarea
            placeholder={user ? "What's on your mind?" : "Login to post..."}
            className="post-input"
            value={newPost}
            onChange={(e) => setNewPost(e.target.value)}
            disabled={!user}
          />
          <button className="post-btn" onClick={handlePost} disabled={!user || !userData}>
            Post
          </button>
        </div>

        {posts.map((post) => (
          <div key={post.id} className="post-card">
            <div className="post-header">
              <div className="post-user-info">
                <FaUserCircle className="avatar" />
                <div>
                  <h4>{post.authorName}</h4>
                  <p className="username">@{post.authorUsername}</p>
                </div>
              </div>
              <p className="time">{new Date(post.createdAt).toLocaleString()}</p>
            </div>

            {editingPostId === post.id ? (
      <>
        <textarea
          className="edit-input"
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
        />
        <button className="save-btn" onClick={() => handleSaveEdit(post.id)}>
          Save
        </button>
        <button className="cancel-btn" onClick={() => setEditingPostId(null)}>
          Cancel
        </button>
      </>
    ) : (
      <p className="post-content">{post.content}</p>
    )}

            <div className="post-actions">
              <button><FaHeart /> {post.likes}</button>
              <button onClick={() => handleOpenComments(post)}><FaComment /> {post.comments}</button>
              <button><FaShare /> {post.shares}</button>
              {user && post.uid === user.uid && (
        <>
          <button onClick={() => handleEdit(post)}>✏️ Edit</button>
          <button onClick={() => handleDelete(post.id)}>🗑️ Delete</button>
        </>
      )}
            </div>
          </div>
        ))}
      </main>

      {/* Right Sidebar */}
      <aside className="sidebar-right">
        <h3>Trending Topics</h3>
        <ul className="trending-list">
          <li>#MentalHealth</li>
          <li>#Community</li>
          <li>#MindfulLiving</li>
          <li>#SafeConnect</li>
        </ul>
      </aside>
      {isCommentsOpen && (
        <CommentsModal post={selectedPost} onClose={() => setIsCommentsOpen(false)} />
      )}

    </div>
  );
}
