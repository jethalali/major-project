import { useEffect, useState } from "react";
import { db } from "../firebase";
import { 
  collection, query, where, getDocs, Timestamp, doc, onSnapshot 
} from "firebase/firestore";

export default function ParentDashboard({ childId }) {
  const [todayCount, setTodayCount] = useState(0);
  const [weekCount, setWeekCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [safeModeStatus, setSafeModeStatus] = useState(null);

  /** 🔵 LIVE LISTENER — Detect if child turns Safe Mode ON / OFF */
  useEffect(() => {
    if (!childId) return;

    const unsub = onSnapshot(doc(db, "users", childId), (snap) => {
      const data = snap.data();
      setSafeModeStatus(data.safeMode); 
    });

    return () => unsub();
  }, [childId]);


  /** 📅 Today count */
  const getTodaysOffCount = async () => {
    if (!childId) return;
  
    // Start of Today (00:00)
    const start = new Date();
    start.setHours(0, 0, 0, 0);
  
    // End of Today (23:59:59)
    const end = new Date();
    end.setHours(23, 59, 59, 999);
  
    const q = query(
      collection(db, "safeModeLogs"),
      where("userId", "==", childId),
      where("action", "==", "turned_off"),
      where("timestamp", ">=", Timestamp.fromDate(start)),
      where("timestamp", "<=", Timestamp.fromDate(end))
    );
  
    const snapshot = await getDocs(q);
    setTodayCount(snapshot.size);
  };
  

  /** 📆 Weekly count */
  const getWeeklyOffCount = async () => {
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);

    const q = query(
      collection(db, "safeModeLogs"),
      where("userId", "==", childId),
      where("action", "==", "turned_off"),
      where("timestamp", ">=", Timestamp.fromDate(lastWeek))
    );

    const snapshot = await getDocs(q);
    setWeekCount(snapshot.size);
  };

  /** 📊 Total count */
  const getTotalOffCount = async () => {
    const q = query(
      collection(db, "safeModeLogs"),
      where("userId", "==", childId),
      where("action", "==", "turned_off")
    );

    const snapshot = await getDocs(q);
    setTotalCount(snapshot.size);
  };

  /** 🔄 Recalculate whenever child Toggles Safe Mode */
  useEffect(() => {
    if (safeModeStatus !== null) {
      getTodaysOffCount();
      getWeeklyOffCount();
      getTotalOffCount();
    }
  }, [safeModeStatus]);

  return (
    <div style={{ padding: "20px" }}>
      <h1>Parent Dashboard</h1>

      <p>
        <b>Child Safe Mode:</b>
        <span style={{ color: safeModeStatus ? "green" : "red" }}>
          {" "}
          {safeModeStatus ? "ON" : "OFF"}
        </span>
      </p>

      <div className="stats">
        <p><b>Turned OFF Today:</b> {todayCount}</p>
        <p><b>Turned OFF This Week:</b> {weekCount}</p>
        <p><b>Total Times Turned OFF:</b> {totalCount}</p>
      </div>
    </div>
  );
}