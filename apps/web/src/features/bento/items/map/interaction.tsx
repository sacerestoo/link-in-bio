import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

type MapZoomDirection = "in" | "out";

type BentoMapController = Readonly<{
  onFinish: () => void;
  onZoom: (direction: MapZoomDirection) => void;
  onLocate: () => void;
}>;

type BentoMapInteraction = Readonly<{
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onRegisterController: (controller: BentoMapController | null) => void;
  onZoom: (direction: MapZoomDirection) => void;
  onLocate: () => void;
}>;

const defaultBentoMapInteraction: BentoMapInteraction = {
  isOpen: false,
  onOpenChange: () => {},
  onRegisterController: () => {},
  onZoom: () => {},
  onLocate: () => {},
};

const BentoMapInteractionContext = createContext(defaultBentoMapInteraction);

export function BentoMapInteractionProvider({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const controllerRef = useRef<BentoMapController | null>(null);
  const onOpenChange = useCallback(
    (nextIsOpen: boolean) => {
      if (isOpen && !nextIsOpen) controllerRef.current?.onFinish();
      setIsOpen(nextIsOpen);
    },
    [isOpen],
  );
  const onRegisterController = useCallback(
    (controller: BentoMapController | null) => {
      controllerRef.current = controller;
    },
    [],
  );
  const onZoom = useCallback((direction: MapZoomDirection) => {
    controllerRef.current?.onZoom(direction);
  }, []);
  const onLocate = useCallback(() => {
    controllerRef.current?.onLocate();
  }, []);
  const value = useMemo(
    () => ({
      isOpen,
      onOpenChange,
      onRegisterController,
      onZoom,
      onLocate,
    }),
    [isOpen, onLocate, onOpenChange, onRegisterController, onZoom],
  );

  return (
    <BentoMapInteractionContext.Provider value={value}>
      {children}
    </BentoMapInteractionContext.Provider>
  );
}

export const useBentoMapInteraction = (): BentoMapInteraction =>
  useContext(BentoMapInteractionContext);
