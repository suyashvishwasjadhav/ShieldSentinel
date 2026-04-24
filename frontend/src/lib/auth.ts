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

export const auth = {
  saveToken: (token: string) => {}, // Tokens are now handled via HttpOnly Cookies

  getToken: (): string | null => null,

  removeToken: () => {},

  saveUser: (user: User) =>
    localStorage.setItem(USER_KEY, JSON.stringify(user)),

  getUser: (): User | null => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); }
    catch { return null; }
  },

  removeUser: () =>
    localStorage.removeItem(USER_KEY),

  isLoggedIn: (): boolean =>
    !!localStorage.getItem(USER_KEY),

  logout: () => {
    localStorage.removeItem(USER_KEY);
  },
};
