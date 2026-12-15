import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { GARMENTS, type Garment, type WaistSize } from "../data/garments";
import { getDefaultSize } from "../lib/format";

export interface BagItem {
  id: string;
  title: string;
  price: number;
  size: WaistSize;
  qty: number;
  image: string;
}

interface StoreContextValue {
  // Shared header search query across pages
  headerSearchQuery: string;
  setHeaderSearchQuery: (query: string) => void;

  // Per-card chosen waist sizes
  cardChosenSize: Record<string, WaistSize>;
  setCardSize: (id: string, size: WaistSize) => void;

  // Header UI state
  isSearchOpen: boolean;
  toggleSearchBar: () => void;
  isMobileMenuOpen: boolean;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;

  // Product modal state
  activeModalItem: Garment | null;
  isProductModalOpen: boolean;
  modalChosenSize: WaistSize;
  setModalChosenSize: (size: WaistSize) => void;
  modalQty: number;
  decModalQty: () => void;
  incModalQty: () => void;
  openProductModal: (id: string) => void;
  closeProductModal: () => void;

  // Bag state
  bag: BagItem[];
  isBagOpen: boolean;
  bagConfirmed: boolean;
  totalUnits: number;
  subtotal: number;
  openBagDrawer: () => void;
  closeBagDrawer: () => void;
  addToBag: (item: Garment, size: WaistSize, qty: number) => void;
  decrementBagItem: (index: number) => void;
  incrementBagItem: (index: number) => void;
  removeBagItem: (index: number) => void;
  checkoutBag: () => void;
  closeAllOverlays: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const INITIAL_BAG: BagItem[] = [
  {
    id: "alpine-olive-engineered",
    title: "Alpine Olive Engineered Cargo",
    price: 2899,
    size: "32",
    qty: 1,
    image: GARMENTS[0].image
  }
];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [headerSearchQuery, setHeaderSearchQuery] = useState<string>("");
  const [cardChosenSize, setCardChosenSize] = useState<Record<string, WaistSize>>({});

  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const [activeModalItem, setActiveModalItem] = useState<Garment | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState<boolean>(false);
  const [modalChosenSize, setModalChosenSize] = useState<WaistSize>("32");
  const [modalQty, setModalQty] = useState<number>(1);

  const [bag, setBag] = useState<BagItem[]>(INITIAL_BAG);
  const [isBagOpen, setIsBagOpen] = useState<boolean>(false);
  const [bagConfirmed, setBagConfirmed] = useState<boolean>(false);

  const setCardSize = useCallback((id: string, size: WaistSize) => {
    setCardChosenSize((prev) => ({ ...prev, [id]: size }));
  }, []);

  const toggleSearchBar = useCallback(() => {
    setIsSearchOpen((prev) => !prev);
  }, []);

  const toggleMobileMenu = useCallback(() => {
    setIsMobileMenuOpen((prev) => !prev);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  const openProductModal = useCallback(
    (id: string) => {
      const item = GARMENTS.find((g) => g.id === id);
      if (!item) return;

      setActiveModalItem(item);
      setModalQty(1);
      setModalChosenSize(cardChosenSize[item.id] || getDefaultSize(item));
      setIsProductModalOpen(true);
    },
    [cardChosenSize]
  );

  const closeProductModal = useCallback(() => {
    setIsProductModalOpen(false);
  }, []);

  const decModalQty = useCallback(() => {
    setModalQty((q) => (q > 1 ? q - 1 : q));
  }, []);

  const incModalQty = useCallback(() => {
    setModalQty((q) => (q < 8 ? q + 1 : q));
  }, []);

  const openBagDrawer = useCallback(() => {
    setIsBagOpen(true);
  }, []);

  const closeBagDrawer = useCallback(() => {
    setIsBagOpen(false);
  }, []);

  const closeAllOverlays = useCallback(() => {
    setIsProductModalOpen(false);
    setIsBagOpen(false);
    setIsMobileMenuOpen(false);
    document.body.style.overflow = "";
  }, []);

  const addToBag = useCallback((item: Garment, size: WaistSize, qty: number) => {
    setBag((prev) => {
      const idx = prev.findIndex((entry) => entry.id === item.id && entry.size === size);
      if (idx !== -1) {
        return prev.map((entry, i) =>
          i === idx ? { ...entry, qty: entry.qty + qty } : entry
        );
      }
      return [
        ...prev,
        {
          id: item.id,
          title: item.title,
          price: item.price,
          size,
          qty,
          image: item.image
        }
      ];
    });
    setBagConfirmed(false);
    setIsBagOpen(true);
  }, []);

  const decrementBagItem = useCallback((index: number) => {
    setBag((prev) =>
      prev.flatMap((entry, i) => {
        if (i !== index) return [entry];
        if (entry.qty > 1) return [{ ...entry, qty: entry.qty - 1 }];
        return [];
      })
    );
  }, []);

  const incrementBagItem = useCallback((index: number) => {
    setBag((prev) =>
      prev.map((entry, i) =>
        i === index ? { ...entry, qty: entry.qty + 1 } : entry
      )
    );
  }, []);

  const removeBagItem = useCallback((index: number) => {
    setBag((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const checkoutBag = useCallback(() => {
    setBag((prev) => {
      if (prev.length === 0) return prev;
      setBagConfirmed(true);
      return [];
    });
  }, []);

  const totalUnits = useMemo(
    () => bag.reduce((acc, item) => acc + item.qty, 0),
    [bag]
  );

  const subtotal = useMemo(
    () => bag.reduce((acc, item) => acc + item.price * item.qty, 0),
    [bag]
  );

  // Body scroll lock for Product Modal and Bag Drawer
  useEffect(() => {
    document.body.style.overflow = isProductModalOpen || isBagOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isProductModalOpen, isBagOpen]);

  // Escape key closes modal and bag drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsProductModalOpen(false);
        setIsBagOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const value: StoreContextValue = {
    headerSearchQuery,
    setHeaderSearchQuery,
    cardChosenSize,
    setCardSize,
    isSearchOpen,
    toggleSearchBar,
    isMobileMenuOpen,
    toggleMobileMenu,
    closeMobileMenu,
    activeModalItem,
    isProductModalOpen,
    modalChosenSize,
    setModalChosenSize,
    modalQty,
    decModalQty,
    incModalQty,
    openProductModal,
    closeProductModal,
    bag,
    isBagOpen,
    bagConfirmed,
    totalUnits,
    subtotal,
    openBagDrawer,
    closeBagDrawer,
    addToBag,
    decrementBagItem,
    incrementBagItem,
    removeBagItem,
    checkoutBag,
    closeAllOverlays
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}
