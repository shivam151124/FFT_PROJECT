import { create } from 'zustand';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  loginStudentAnonymous,
  loginTeacherGoogle,
  logoutUser
} from '../lib/firebase';

let studentSignIn = null;

export const useAuthStore = create((set) => ({
  user: null,
  role: null,
  loading: false,
  authInitialized: false,

  initAuth: () => {
    return onAuthStateChanged(auth, (user) => {
      set({
        user: user || null,
        role: user ? (user.isAnonymous ? 'student' : 'teacher') : null,
        loading: false,
        authInitialized: true,
      });
    });
  },

  signInStudent: (fresh) => {
    if (!studentSignIn) {
      set({ loading: true });
      studentSignIn = loginStudentAnonymous(fresh)
        .then((user) => {
          set({ user, role: 'student', loading: false });
          return user;
        })
        .catch((err) => {
          set({ loading: false });
          throw err;
        })
        .finally(() => {
          studentSignIn = null;
        });
    }
    return studentSignIn;
  },

  signInTeacher: async () => {
    set({ loading: true });
    try {
      const user = await loginTeacherGoogle();
      set({ user, role: 'teacher', loading: false });
      return user;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  signOut: async () => {
    await logoutUser();
    set({ user: null, role: null, loading: false });
  },
}));
