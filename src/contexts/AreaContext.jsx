import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';

import {
  ALL_AREAS_NAME,
  createAllAreasSelection,
  defaultArea,
  isAllAreasSelection,
} from '@/data';

const STORAGE_KEY = 'moltol.selectedArea';
const AreaContext = createContext(null);

function canUseStorage() {
  return !(Platform.OS === 'web' && typeof window === 'undefined');
}

export function AreaProvider({ children }) {
  const isMountedRef = useRef(true);
  const [selectedArea, setSelectedAreaState] = useState(defaultArea.name);
  const [loading, setLoading] = useState(true);
  const [cachedCatalog, setCachedCatalog] = useState(null);

  useEffect(() => {
    isMountedRef.current = true;

    async function hydrateArea() {
      if (!canUseStorage()) {
        if (isMountedRef.current) {
          setLoading(false);
        }
        return;
      }

      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!isMountedRef.current) {
          return;
        }
        if (typeof stored === 'string' && stored.trim()) {
          setSelectedAreaState(
            isAllAreasSelection(stored) ? ALL_AREAS_NAME : stored.trim()
          );
        }
      } catch {
        // Keep default area if storage read fails.
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    }

    hydrateArea();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const persistArea = useCallback((nextValue) => {
    if (!canUseStorage()) {
      return;
    }
    AsyncStorage.setItem(STORAGE_KEY, nextValue).catch(() => {});
  }, []);

  const setArea = useCallback(
    (areaValue) => {
      const trimmed = String(areaValue ?? '').trim();
      if (!trimmed) {
        return;
      }
      const nextValue = isAllAreasSelection(trimmed)
        ? ALL_AREAS_NAME
        : trimmed;
      setSelectedAreaState((current) => {
        if (current === nextValue) {
          return current;
        }
        persistArea(nextValue);
        return nextValue;
      });
    },
    [persistArea]
  );

  const setAllAreas = useCallback(() => {
    setSelectedAreaState((current) => {
      if (current === ALL_AREAS_NAME) {
        return current;
      }
      persistArea(ALL_AREAS_NAME);
      return ALL_AREAS_NAME;
    });
  }, [persistArea]);

  const isAllAreas = isAllAreasSelection(selectedArea);

  const areaScope = useMemo(
    () =>
      isAllAreas
        ? createAllAreasSelection()
        : {
            id: null,
            name: selectedArea,
            isAllAreas: false,
          },
    [isAllAreas, selectedArea]
  );

  const updateCatalogCache = useCallback((areaName, payload) => {
    setCachedCatalog({
      areaName,
      updatedAt: Date.now(),
      ...payload,
    });
  }, []);

  const clearCatalogCache = useCallback(() => {
    setCachedCatalog(null);
  }, []);

  const value = useMemo(
    () => ({
      selectedArea,
      areaScope,
      isAllAreas,
      loading,
      setArea,
      setAllAreas,
      cachedCatalog,
      updateCatalogCache,
      clearCatalogCache,
    }),
    [
      selectedArea,
      areaScope,
      isAllAreas,
      loading,
      setArea,
      setAllAreas,
      cachedCatalog,
      updateCatalogCache,
      clearCatalogCache,
    ]
  );

  return <AreaContext.Provider value={value}>{children}</AreaContext.Provider>;
}

export function useArea() {
  const context = useContext(AreaContext);
  if (!context) {
    throw new Error('useArea must be used inside an AreaProvider.');
  }
  return context;
}
