export type AuthMode = "sign-in" | "sign-up";

export type AuthRouteChangeHandler = (mode: AuthMode, handle?: string) => void;
