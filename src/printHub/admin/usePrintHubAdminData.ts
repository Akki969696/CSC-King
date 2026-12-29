import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  normalizeFirestoreOrder,
  syncWalkInOrdersToFirestore,
  timestampToIso,
} from '../service';
import { usePrintHub } from '../PrintHubContext';
import type {
  PrintHubActivityLog,
  PrintHubCustomer,
  PrintHubOrder,
  PrintHubPayment,
} from '../types';

export interface AdminMetrics {
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  printingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  todayOrders: number;
  monthOrders: number;
  todaySales: number;
  monthSales: number;
  totalSales: number;
  cashCollected: number;
  upiCollected: number;
  pendingPaymentAmount: number;
  totalPages: number;
  bwPages: number;
  colorPages: number;
}

export function usePrintHubAdminData() {
  const { authReady, isAdmin, user } = usePrintHub();
  const [orders, setOrders] = useState<PrintHubOrder[]>([]);
  const [payments, setPayments] = useState<PrintHubPayment[]>([]);
  const [customers, setCustomers] = useState<PrintHubCustomer[]>([]);
  const [logs, setLogs] = useState<PrintHubActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const runSync = useCallback(async () => {
    if (!authReady || !isAdmin || !user) return;
    setSyncing(true);
    try {
      await syncWalkInOrdersToFirestore();
    } finally {
      setSyncing(false);
    }
  }, [authReady, isAdmin, user]);

  useEffect(() => {
    if (!authReady || !isAdmin || !user) {
      setLoading(false);
      return;
    }

    void runSync();
    setLoading(true);

    const ordersQ = query(
      collection(db, 'printHubOrders'),
      orderBy('createdAt', 'desc'),
      limit(250)
    );
    const paymentsQ = query(
      collection(db, 'printHubPayments'),
      orderBy('createdAt', 'desc'),
      limit(250)
    );
    const customersQ = query(
      collection(db, 'printHubCustomers'),
      orderBy('updatedAt', 'desc'),
      limit(250)
    );
    const logsQ = query(
      collection(db, 'printHubActivityLogs'),
      orderBy('createdAt', 'desc'),
      limit(150)
    );

    const unsubOrders = onSnapshot(
      ordersQ,
      (snap) => {
        const list = snap.docs.map((d) =>
          normalizeFirestoreOrder(d.id, d.data() as Record<string, unknown>)
        );
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'printHubOrders');
      }
    );

    const unsubPayments = onSnapshot(
      paymentsQ,
      (snap) => {
        const list: PrintHubPayment[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderId: String(data.orderId || ''),
            orderNumber: String(data.orderNumber || ''),
            ownerUid: String(data.ownerUid || ''),
            customerName: String(data.customerName || ''),
            customerPhone: String(data.customerPhone || ''),
            method: data.method === 'upi' ? 'upi' : 'cash',
            amount: Number(data.amount) || 0,
            status: (data.status as PrintHubPayment['status']) || 'pending_verification',
            upiTransactionRef: typeof data.upiTransactionRef === 'string' ? data.upiTransactionRef : undefined,
            note: typeof data.note === 'string' ? data.note : undefined,
            recordedByEmail: typeof data.recordedByEmail === 'string' ? data.recordedByEmail : undefined,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
            verifiedAt: data.verifiedAt ? timestampToIso(data.verifiedAt) : null,
          };
        });
        setPayments(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'printHubPayments');
      }
    );

    const unsubCustomers = onSnapshot(
      customersQ,
      (snap) => {
        const list: PrintHubCustomer[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerUid: String(data.ownerUid || ''),
            name: String(data.name || ''),
            phone: String(data.phone || d.id),
            orderCount: Number(data.orderCount) || 0,
            totalSpent: Number(data.totalSpent) || 0,
            lastOrderNumber: typeof data.lastOrderNumber === 'string' ? data.lastOrderNumber : undefined,
            notes: typeof data.notes === 'string' ? data.notes : undefined,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        setCustomers(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'printHubCustomers');
      }
    );

    const unsubLogs = onSnapshot(
      logsQ,
      (snap) => {
        const list: PrintHubActivityLog[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            action: String(data.action || ''),
            entityType: (data.entityType as PrintHubActivityLog['entityType']) || 'order',
            entityId: String(data.entityId || ''),
            actorUid: String(data.actorUid || ''),
            actorEmail: String(data.actorEmail || ''),
            summary: String(data.summary || ''),
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setLogs(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'printHubActivityLogs');
      }
    );

    return () => {
      unsubOrders();
      unsubPayments();
      unsubCustomers();
      unsubLogs();
    };
  }, [authReady, isAdmin, user, runSync]);

  const metrics: AdminMetrics = useMemo(() => {
    const now = new Date();
    const todayY = now.getFullYear();
    const todayM = now.getMonth();
    const todayD = now.getDate();

    let pendingOrders = 0;
    let acceptedOrders = 0;
    let printingOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;
    let todayOrders = 0;
    let monthOrders = 0;
    let todaySales = 0;
    let monthSales = 0;
    let totalSales = 0;
    let pendingPaymentAmount = 0;
    let totalPages = 0;
    let bwPages = 0;
    let colorPages = 0;

    for (const o of orders) {
      if (o.status === 'pending') pendingOrders++;
      else if (o.status === 'accepted') acceptedOrders++;
      else if (o.status === 'printing') printingOrders++;
      else if (o.status === 'completed') completedOrders++;
      else if (o.status === 'cancelled') cancelledOrders++;

      if (o.status === 'cancelled') continue;

      const dt = new Date(o.createdAt);
      const isSameMonth = dt.getFullYear() === todayY && dt.getMonth() === todayM;
      const isToday = isSameMonth && dt.getDate() === todayD;

      if (isToday) {
        todayOrders++;
        todaySales += o.totalAmount;
      }
      if (isSameMonth) {
        monthOrders++;
        monthSales += o.totalAmount;
      }

      totalSales += o.totalAmount;
      pendingPaymentAmount += o.balanceDue;
      totalPages += o.totalPrintablePages;
      bwPages += o.bwPages;
      colorPages += o.colorPages;
    }

    let cashCollected = 0;
    let upiCollected = 0;
    for (const p of payments) {
      if (p.status === 'paid' || p.status === 'verified') {
        if (p.method === 'upi') upiCollected += p.amount;
        else cashCollected += p.amount;
      }
    }

    return {
      totalOrders: orders.length,
      pendingOrders,
      acceptedOrders,
      printingOrders,
      completedOrders,
      cancelledOrders,
      todayOrders,
      monthOrders,
      todaySales: Math.round(todaySales * 100) / 100,
      monthSales: Math.round(monthSales * 100) / 100,
      totalSales: Math.round(totalSales * 100) / 100,
      cashCollected: Math.round(cashCollected * 100) / 100,
      upiCollected: Math.round(upiCollected * 100) / 100,
      pendingPaymentAmount: Math.round(pendingPaymentAmount * 100) / 100,
      totalPages,
      bwPages,
      colorPages,
    };
  }, [orders, payments]);

  return {
    orders,
    payments,
    customers,
    logs,
    metrics,
    loading,
    syncing,
    runSync,
  };
}
