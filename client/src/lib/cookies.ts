import Cookies from "js-cookie";

export const AUTH_TOKEN_COOKIE = "token";
export const AUTH_USER_COOKIE = "auth:user";

type SameSitePolicy = "Lax" | "Strict" | "None";

interface SetCookieOptions {
  maxAgeDays?: number;
  path?: string;
  sameSite?: SameSitePolicy;
  secure?: boolean;
}

const isHttps = (): boolean => window.location.protocol === "https:";

export const setCookie = (
  name: string,
  value: string,
  options: SetCookieOptions = {}
): void => {
  const { maxAgeDays, path = "/", sameSite = "Lax", secure } = options;

  Cookies.set(name, value, {
    path,
    sameSite,
    secure: secure ?? isHttps(),
    ...(typeof maxAgeDays === "number" ? { expires: maxAgeDays } : {}),
  });
};

export const getCookie = (name: string): string | null => {
  return Cookies.get(name) ?? null;
};

export const removeCookie = (name: string, path = "/"): void => {
  Cookies.remove(name, { path });
};
