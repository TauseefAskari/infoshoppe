import { useCallback, useEffect, useRef, useState } from 'react';
import ConfirmDialog from '../components/common/ConfirmDialog';

export function useConfirmDialog() {
  const [options, setOptions] = useState(null);
  const resolveRef = useRef(null);

  const confirm = useCallback((nextOptions) => new Promise((resolve) => {
    resolveRef.current?.(false);
    resolveRef.current = resolve;
    setOptions(nextOptions);
  }), []);

  const finish = useCallback((confirmed) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setOptions(null);
    resolve?.(confirmed);
  }, []);

  useEffect(() => () => {
    resolveRef.current?.(false);
    resolveRef.current = null;
  }, []);

  const confirmationDialog = options
    ? (
      <ConfirmDialog
        {...options}
        onConfirm={() => finish(true)}
        onCancel={() => finish(false)}
      />
    )
    : null;

  return { confirm, confirmationDialog };
}
