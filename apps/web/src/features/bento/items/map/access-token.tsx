import { createContext, useContext, type ReactNode } from "react";

const MapboxAccessTokenContext = createContext<string | undefined>(undefined);

export function MapboxAccessTokenProvider({
  token,
  children,
}: Readonly<{ token: string | undefined; children: ReactNode }>) {
  return (
    <MapboxAccessTokenContext.Provider value={token}>
      {children}
    </MapboxAccessTokenContext.Provider>
  );
}

export const useMapboxAccessToken = () => useContext(MapboxAccessTokenContext);
