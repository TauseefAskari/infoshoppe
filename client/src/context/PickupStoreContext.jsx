import { useCallback, useMemo, useState } from 'react';
import { PickupStoreContext } from './pickupStoreContext';

const STORAGE_KEY = 'infoshoppee.pickupStoreId';

function readStoredId() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Remembers the customer's preferred pickup store in the browser (never trusted by the server). */
export function PickupStoreProvider({ stores, children }) {
  const [selectedId, setSelectedId] = useState(readStoredId);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const selectedStore = useMemo(
    () => stores.find((store) => store.id === selectedId) ?? null,
    [stores, selectedId],
  );

  const selectStore = useCallback((id) => {
    setSelectedId(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
    setIsPickerOpen(false);
  }, []);
  const openPicker = useCallback(() => setIsPickerOpen(true), []);
  const closePicker = useCallback(() => setIsPickerOpen(false), []);

  const value = useMemo(
    () => ({ stores, selectedStore, selectStore, isPickerOpen, openPicker, closePicker }),
    [stores, selectedStore, selectStore, isPickerOpen, openPicker, closePicker],
  );

  return <PickupStoreContext.Provider value={value}>{children}</PickupStoreContext.Provider>;
}
