import { db } from "./firebase";
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  getDocs,
  Timestamp 
} from "firebase/firestore";

export interface DriverProfile {
  walletAddress: string;
  phoneNumber: string;
  alias: string;
  createdAt: string;
  totalRides: number;
}

export interface RideTransaction {
  txHash: string;
  driverAddress: string;
  riderAddress: string;
  fiatAmount: number; // NGN
  stableAmount: number; // USDT/USDm
  tokenSymbol: string;
  timestamp: string;
  status: "pending" | "confirmed" | "failed";
}

const IS_FIREBASE_ENABLED = !!(db && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);

// LocalStorage helpers
const getLocalData = <T>(key: string): T[] => {
  if (typeof window === "undefined") return [];
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const saveLocalData = <T>(key: string, data: T[]) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(data));
};

export async function saveDriverProfile(profile: DriverProfile): Promise<void> {
  if (IS_FIREBASE_ENABLED && db) {
    try {
      const docRef = doc(db, "drivers", profile.walletAddress.toLowerCase());
      await setDoc(docRef, {
        ...profile,
        updatedAt: Timestamp.now()
      });
      return;
    } catch (e) {
      console.warn("Firebase saveDriverProfile failed, falling back to local storage", e);
    }
  }

  // Fallback to localStorage
  const profiles = getLocalData<DriverProfile>("ridepay_drivers");
  const filtered = profiles.filter(p => p.walletAddress.toLowerCase() !== profile.walletAddress.toLowerCase());
  filtered.push(profile);
  saveLocalData("ridepay_drivers", filtered);
}

export async function getDriverProfile(address: string): Promise<DriverProfile | null> {
  const cleanAddress = address.toLowerCase();
  if (IS_FIREBASE_ENABLED && db) {
    try {
      const docRef = doc(db, "drivers", cleanAddress);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data() as DriverProfile;
      }
    } catch (e) {
      console.warn("Firebase getDriverProfile failed, falling back to local storage", e);
    }
  }

  // Fallback to localStorage
  const profiles = getLocalData<DriverProfile>("ridepay_drivers");
  return profiles.find(p => p.walletAddress.toLowerCase() === cleanAddress) || null;
}

export async function addTransaction(tx: Omit<RideTransaction, "status" | "timestamp">): Promise<void> {
  const fullTx: RideTransaction = {
    ...tx,
    status: "pending",
    timestamp: new Date().toISOString()
  };

  if (IS_FIREBASE_ENABLED && db) {
    try {
      const docRef = doc(db, "transactions_metadata", tx.txHash.toLowerCase());
      await setDoc(docRef, {
        ...fullTx,
        timestamp: Timestamp.fromDate(new Date(fullTx.timestamp))
      });
      return;
    } catch (e) {
      console.warn("Firebase addTransaction failed, falling back to local storage", e);
    }
  }

  // Fallback to localStorage
  const txs = getLocalData<RideTransaction>("ridepay_transactions");
  txs.push(fullTx);
  saveLocalData("ridepay_transactions", txs);

  // Trigger custom event for same-tab/same-origin listeners
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("ridepay_new_transaction", { detail: fullTx }));
  }
}

export async function updateTransactionStatus(txHash: string, status: "confirmed" | "failed"): Promise<void> {
  const cleanHash = txHash.toLowerCase();
  if (IS_FIREBASE_ENABLED && db) {
    try {
      const docRef = doc(db, "transactions_metadata", cleanHash);
      await updateDoc(docRef, { status });
      return;
    } catch (e) {
      console.warn("Firebase updateTransactionStatus failed, falling back to local storage", e);
    }
  }

  // Fallback to localStorage
  const txs = getLocalData<RideTransaction>("ridepay_transactions");
  const tx = txs.find(t => t.txHash.toLowerCase() === cleanHash);
  if (tx) {
    tx.status = status;
    saveLocalData("ridepay_transactions", txs);
    
    // Trigger custom event
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("ridepay_transaction_updated", { detail: tx }));
    }
  }
}

export async function getDriverTransactions(address: string): Promise<RideTransaction[]> {
  const cleanAddress = address.toLowerCase();
  if (IS_FIREBASE_ENABLED && db) {
    try {
      const q = query(
        collection(db, "transactions_metadata"),
        where("driverAddress", "==", cleanAddress),
        orderBy("timestamp", "desc")
      );
      const querySnapshot = await getDocs(q);
      const txs: RideTransaction[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        txs.push({
          ...data,
          timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate().toISOString() : data.timestamp
        } as RideTransaction);
      });
      return txs;
    } catch (e) {
      console.warn("Firebase getDriverTransactions failed, falling back to local storage", e);
    }
  }

  // Fallback to localStorage
  const txs = getLocalData<RideTransaction>("ridepay_transactions");
  return txs
    .filter(t => t.driverAddress.toLowerCase() === cleanAddress)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function subscribeToDriverTransactions(
  address: string, 
  callback: (transactions: RideTransaction[]) => void
): () => void {
  const cleanAddress = address.toLowerCase();
  if (IS_FIREBASE_ENABLED && db) {
    try {
      const q = query(
        collection(db, "transactions_metadata"),
        where("driverAddress", "==", cleanAddress),
        orderBy("timestamp", "desc")
      );
      
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const txs: RideTransaction[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          txs.push({
            ...data,
            timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate().toISOString() : data.timestamp
          } as RideTransaction);
        });
        callback(txs);
      }, (e) => {
        console.warn("Firestore subscription error, falling back to localStorage polling", e);
      });
      return unsubscribe;
    } catch (e) {
      console.warn("Firebase subscribe failed, falling back to local storage polling", e);
    }
  }

  // Fallback: poll localStorage or listen to local custom events
  const handleLocalChange = () => {
    getDriverTransactions(cleanAddress).then(callback);
  };

  if (typeof window !== "undefined") {
    window.addEventListener("ridepay_new_transaction", handleLocalChange);
    window.addEventListener("ridepay_transaction_updated", handleLocalChange);
    window.addEventListener("storage", handleLocalChange); // for cross-tab updates
  }

  // Initial call
  getDriverTransactions(cleanAddress).then(callback);

  // Return unsubscribe cleanup function
  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener("ridepay_new_transaction", handleLocalChange);
      window.removeEventListener("ridepay_transaction_updated", handleLocalChange);
      window.removeEventListener("storage", handleLocalChange);
    }
  };
}
