import { useContext } from 'react';
import { PickupStoreContext } from '../context/pickupStoreContext';

const FALLBACK = {
  stores: [],
  selectedStore: null,
  selectStore: () => {},
  isPickerOpen: false,
  openPicker: () => {},
  closePicker: () => {},
};

/** Safe outside the provider, so isolated component renders never crash. */
export function usePickupStore() {
  return useContext(PickupStoreContext) ?? FALLBACK;
}
