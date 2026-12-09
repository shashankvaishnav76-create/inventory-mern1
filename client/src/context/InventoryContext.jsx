import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';

const InventoryContext = createContext(null);

// Data now comes from the API. Each action sends the change, then reloads everything,
// so every page shows the latest database state. Actions return an error string or null.
export function InventoryProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(async () => {
    try {
      const data = await api.bootstrap();
      setState({ status: 'ready', data, error: null });
    } catch (err) {
      setState((s) => ({ status: s.data ? 'ready' : 'error', data: s.data, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (call) => {
    try {
      await call();
      await load();
      return null;
    } catch (err) {
      return err.message;
    }
  };

  const value = useMemo(
    () => ({
      status: state.status,
      data: state.data,
      error: state.error,
      reload: load,
      addProduct: (fields) => run(() => api.createProduct(fields)),
      updateProduct: (id, fields) => run(() => api.updateProduct(id, fields)),
      recordMovement: (body) => run(() => api.recordMovement(body)),
      transferStock: ({ productId, fromWarehouseId, toWarehouseId, qty, note }) =>
        run(() =>
          api.recordMovement({ type: 'transfer', productId, warehouseId: fromWarehouseId, toWarehouseId, qty, note })
        ),
      createPurchaseOrder: (body) => run(() => api.createPurchaseOrder(body)),
      receivePurchaseOrder: (id, warehouseId) => run(() => api.receivePurchaseOrder(id, warehouseId)),
    }),
    // run/load are recreated per render; state drives updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, load]
  );

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used inside InventoryProvider');
  return ctx;
}
