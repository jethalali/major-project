import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";

export async function generateUniqueUsername(baseName) {
  const usersRef = collection(db, "users");
  let username = baseName;
  let isUnique = false;

  while (!isUnique) {
    // Add random 3- or 4-digit number to base name
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${baseName}_${randomNum}`;

    // Check if username exists
    const q = query(usersRef, where("userName", "==", candidate));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      username = candidate;
      isUnique = true;
    }
  }

  return username;
}