const USER_KEY = "ss_user";

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  plan: "free" | "pro" | "enterprise";
  scan_count: number;
  is_verified: boolean;
}

// Use sessionStorage so login works in Private/Incognito mode too
const storage = (() => {
  try {
    localStorage.setItem("__test__", "1");
    localStorage.removeItem("__test__");
    return localStorage;
  } catch {
    return sessionStorage;
  }
})();

export const auth = {
  saveToken: (token: string) =>
    storage.setItem("ss_token", token),

  getToken: (): string | null =>
    storage.getItem("ss_token"),

  removeToken: () =>
    storage.removeItem("ss_token"),

  saveUser: (user: User) =>
    storage.setItem(USER_KEY, JSON.stringify(user)),

  getUser: (): User | null => {
    const raw = storage.getItem(USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); }
    catch { return null; }
  },

  removeUser: () =>
    storage.removeItem(USER_KEY),

  isLoggedIn: (): boolean =>
    !!storage.getItem(USER_KEY),

  logout: () => {
    storage.removeItem(USER_KEY);
  },
};
