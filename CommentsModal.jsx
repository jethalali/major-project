import React, { useEffect, useState } from "react";
import { db, auth } from "../firebase";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  serverTimestamp,
  where
} from "firebase/firestore";
import { FaTimes, FaReply, FaEdit, FaTrash } from "react-icons/fa";

export default function CommentsModal({ post, onClose }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState("");

  const user = auth.currentUser;

  // 🔹 Fetch comments
  useEffect(() => {
    const fetchComments = async () => {
      const commentsRef = collection(db, "posts", post.id, "comments");
      const q = query(commentsRef, orderBy("createdAt", "asc"));
      const snapshot = await getDocs(q);
      const commentsData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setComments(commentsData);
    };
    fetchComments();
  }, [post.id]);

  // 🔹 Add new comment or reply
  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    const comment = {
      uid: user.uid,
      content: newComment,
      parentId: replyTo || null,
      createdAt: serverTimestamp(),
      authorName: user.displayName || "Anonymous",
      authorUsername: user.email.split("@")[0],
    };

    const commentsRef = collection(db, "posts", post.id, "comments");
    await addDoc(commentsRef, comment);
    setNewComment("");
    setReplyTo(null);
    window.location.reload(); // refresh comments temporarily
  };

  // 🔹 Edit comment
  const handleSaveEdit = async (id) => {
    const commentRef = doc(db, "posts", post.id, "comments", id);
    await updateDoc(commentRef, { content: editContent });
    setEditingId(null);
    setEditContent("");
    window.location.reload();
  };

  // 🔹 Delete comment
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this comment?")) return;
    await deleteDoc(doc(db, "posts", post.id, "comments", id));
    window.location.reload();
  };

  // 🔹 Recursive replies renderer
  const renderComments = (parentId = null) => {
    return comments
      .filter((c) => c.parentId === parentId)
      .map((c) => (
        <div key={c.id} className="comment-box">
          <div className="comment-header">
            <strong>{c.authorName}</strong> <span>@{c.authorUsername}</span>
          </div>

          {editingId === c.id ? (
            <>
              <textarea
                className="edit-comment-input"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
              />
              <button onClick={() => handleSaveEdit(c.id)}>Save</button>
              <button onClick={() => setEditingId(null)}>Cancel</button>
            </>
          ) : (
            <p>{c.content}</p>
          )}

          <div className="comment-actions">
            <button onClick={() => setReplyTo(c.id)}><FaReply /> Reply</button>
            {user && c.uid === user.uid && (
              <>
                <button onClick={() => { setEditingId(c.id); setEditContent(c.content); }}><FaEdit /> Edit</button>
                <button onClick={() => handleDelete(c.id)}><FaTrash /> Delete</button>
              </>
            )}
          </div>

          {/* Render replies recursively */}
          <div className="reply-thread">{renderComments(c.id)}</div>
        </div>
      ));
  };

  return (
    <div className="modal-overlay">
      <div className="comments-modal">
        <div className="modal-header">
          <h3>Comments for "{post.content.substring(0, 30)}..."</h3>
          <button className="close-btn" onClick={onClose}><FaTimes /></button>
        </div>

        <div className="comments-list">{renderComments()}</div>

        <div className="add-comment-section">
          {replyTo && (
            <p className="replying-to">
              Replying to comment #{replyTo}
              <button onClick={() => setReplyTo(null)}>Cancel</button>
            </p>
          )}
          <textarea
            placeholder="Write a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <button onClick={handleAddComment}>Post</button>
        </div>
      </div>
    </div>
  );
}
