import { useEffect, useState } from 'react';
import { api } from './api.js';

export function useClasses() {
  const [classes, setClasses] = useState([]);
  const [error, setError] = useState('');
  const reload = () => api('/classes').then(setClasses).catch((e) => setError(e.message));
  useEffect(() => { reload(); }, []);
  return { classes, error, reload };
}
