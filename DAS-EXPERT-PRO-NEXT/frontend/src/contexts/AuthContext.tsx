import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification as sendEmailVerificationTo,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { UserWithRole, AuthContextType, UserRole, SpaceData } from '../lib/types';

const ADMIN_EMAIL = 'aksantisaidiadan001@gmail.com';

const AuthContext = createContext<AuthContextType | null>(null);

export { AuthContext };

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Helper function to check if user is the owner/operator of the current space
export function useIsOp() {
  const { user, mySpace } = useAuth();
  if (!user || !mySpace) return false;
  // Traders are operators of their own space
  return mySpace.kind === 'trader' && mySpace.traderUid === user.uid;
}

// Helper function to check if user is the investor in the current space
export function useIsInv() {
  const { user, mySpace } = useAuth();
  if (!user || !mySpace) return false;
  // Investors are investors in their own space
  return mySpace.kind === 'investor' && mySpace.investorUid === user.uid;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserWithRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [myRole, setMyRole] = useState<UserRole | null>(null);
  const [mySpace, setMySpace] = useState<SpaceData | null>(null);
  const [unsubscribeSpaces, setUnsubscribeSpaces] = useState<(() => void) | null>(null);

  const isAdmin = !!user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL;

  // Get user info from Firestore
  const fetchUserSpaces = async (uid: string) => {
    try {
      // Check if user is a space owner (trader/portfolio/learner)
      const spaceDoc = await getDoc(doc(db, 'spaces', uid));
      if (spaceDoc.exists()) {
        const data = spaceDoc.data() as SpaceData;
        setMySpace({
          id: uid,
          kind: data.kind,
          label: data.label,
          email: data.email,
          active: data.active,
          traderUid: data.traderUid,
          investorUid: data.investorUid,
          capital: data.capital,
          startBal: data.startBal,
          formula: data.formula,
          clientPct: data.clientPct,
          tMin: data.tMin,
          tMax: data.tMax,
          ddMax: data.ddMax,
          hwm: data.hwm,
          startDate: data.startDate,
          investorEmail: data.investorEmail
        });
        setMyRole(data.kind || 'investor');

        // Listen to space updates
        const unsub = onSnapshot(doc(db, 'spaces', uid), (snap) => {
          if (snap.exists()) {
            const snapData = snap.data() as SpaceData;
            setMySpace({
              id: uid,
              kind: snapData.kind,
              label: snapData.label,
              email: snapData.email,
              active: snapData.active,
              traderUid: snapData.traderUid,
              investorUid: snapData.investorUid,
              capital: snapData.capital,
              startBal: snapData.startBal,
              formula: snapData.formula,
              clientPct: snapData.clientPct,
              tMin: snapData.tMin,
              tMax: snapData.tMax,
              ddMax: snapData.ddMax,
              hwm: snapData.hwm,
              startDate: snapData.startDate,
              investorEmail: snapData.investorEmail
            });
          }
        });
        setUnsubscribeSpaces(() => unsub);
        return data.kind || 'investor';
      }

      setMyRole(null);
      return null;
    } catch (error) {
      console.error('Error fetching user spaces:', error);
      setMyRole(null);
      return null;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setLoading(true);

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const role = await fetchUserSpaces(uid) as UserRole | null;

        const userWithRole: UserWithRole = {
          uid,
          email: firebaseUser.email,
          emailVerified: firebaseUser.emailVerified,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          role: role ?? undefined,
          space: mySpace ?? undefined,
        };

        setUser(userWithRole);

        // Update last login in Firestore (non-critical)
        try {
          await setDoc(doc(db, 'users', uid), {
            email: firebaseUser.email,
            lastLogin: Math.floor(Date.now() / 1000)
          }, { merge: true });
        } catch (e) {
          // Ignore errors - user may not have Firestore permissions
        }
      } else {
        setUser(null);
        setMyRole(null);
        setMySpace(null);
      }

      setLoading(false);
    });

    return () => {
      unsubscribe();
      if (unsubscribeSpaces) {
        unsubscribeSpaces();
      }
    };
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const signUp = async (email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerificationTo(result.user);
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const sendEmailVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerificationTo(auth.currentUser);
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    isAdmin,
    myRole,
    mySpace,
    login,
    loginWithGoogle,
    logout,
    signUp,
    sendPasswordReset,
    sendEmailVerification,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}