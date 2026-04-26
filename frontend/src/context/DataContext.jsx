'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const DataContext = createContext();

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [trends, setTrends] = useState([]);
  const [socket, setSocket] = useState(null);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (user) {
      fetchDashboard();
      fetchTrends();

      const newSocket = io(process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000');
      newSocket.emit('joinUserRoom', user.id);
      
      newSocket.on('mealLogged', () => { fetchDashboard(); fetchTrends(); });
      newSocket.on('mealDeleted', () => { fetchDashboard(); fetchTrends(); });
      newSocket.on('hydrationUpdated', () => { fetchDashboard(); });
      newSocket.on('healthAlert', (alert) => {
        setAlerts(prev => [alert, ...prev]);
        setTimeout(() => setAlerts(prev => prev.slice(1)), 10000);
      });

      setSocket(newSocket);
      return () => newSocket.disconnect();
    } else {
      setDashboard(null);
      setTrends([]);
    }
  }, [user]);

  const fetchDashboard = async () => {
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/dashboard`);
      setDashboard(res.data);
    } catch(e) {
      console.error('Dashboard fetch error', e);
    }
  };

  const fetchTrends = async () => {
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/nutrition-summary`);
      setTrends(res.data);
    } catch(e) {
      console.error('Trends fetch error', e);
    }
  };

  const logMeal = async (food_id, quantity, meal_type) => {
    const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/log-meal`, { food_id, quantity, meal_type });
    fetchDashboard();
    fetchTrends();
    return res.data;
  };

  const deleteMeal = async (logId) => {
    await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/api/meals/${logId}`);
    fetchDashboard();
    fetchTrends();
  };

  const logWater = async (amount_ml) => {
    const res = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/api/water/log-water`, { amount_ml });
    return res.data;
  };

  return (
    <DataContext.Provider value={{ dashboard, trends, logMeal, deleteMeal, logWater, socket, alerts, fetchDashboard, fetchTrends }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);
