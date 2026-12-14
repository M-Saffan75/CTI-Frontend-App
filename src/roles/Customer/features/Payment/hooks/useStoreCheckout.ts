import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { normalizeApiError } from '@/services/apiError';
import { StoreCheckoutBody, getStoreCheckout, initStoreCheckout } from '../services/storeCheckoutApi';

export type StoreProblem = 'failed' | 'refunded' | 'onHold' | 'waiting' | 'error';

interface Handlers {
  onPlaced: (order: { orderNo: string; alreadyPaid: boolean }) => void;
  onProblem: (problem: StoreProblem, message: string) => void;
}

export function useStoreCheckout(refurbished: boolean, { onPlaced, onProblem }: Handlers) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState({ url: '', checkoutId: '', amount: 0 });
  const [step, setStep] = useState<'confirm' | 'paying' | null>(null);
  // sent to iyzico but no final answer yet: paying again is blocked until it is known
  const [waitingId, setWaitingId] = useState('');
  const lock = useRef(false);

  const run = async (task: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await task();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  // Only the server knows whether the money and the order exist
  const check = (checkoutId: string) =>
    run(async () => {
      try {
        const { status, orderNo } = await getStoreCheckout(refurbished, checkoutId);
        setWaitingId(status === 'verifying' ? checkoutId : '');
        if (status === 'completed') onPlaced({ orderNo, alreadyPaid: false });
        else if (status === 'verifying') onProblem('waiting', '');
        else onProblem(status === 'on_hold' ? 'onHold' : status, '');
      } catch {
        setWaitingId(checkoutId);
        onProblem('waiting', '');
      }
    });

  const start = (body: StoreCheckoutBody, shownTotal: number) => {
    if (waitingId) return;
    run(async () => {
      try {
        const res = await initStoreCheckout(refurbished, body);
        if (res.alreadyPaid) {
          onPlaced({ orderNo: '', alreadyPaid: true });
        } else if (!res.paymentPageUrl || !res.checkoutId) {
          onProblem('error', res.message || t('flow.pay.startFailed'));
        } else {
          setSession({ url: res.paymentPageUrl, checkoutId: res.checkoutId, amount: res.amount });
          // the server prices the order itself: say so before paying a different amount
          setStep(Math.abs(res.amount - shownTotal) >= 0.01 ? 'confirm' : 'paying');
        }
      } catch (e) {
        const error = normalizeApiError(e);
        // no answer while only opening the page, so nothing can have been charged
        const unanswered = error.isNetworkError || error.isTimeout;
        onProblem('error', unanswered ? `${error.message} ${t('flow.store.nothingCharged')}` : error.message);
      }
    });
  };

  return {
    busy,
    waiting: Boolean(waitingId),
    amount: session.amount,
    askTotal: step === 'confirm',
    pageUrl: step === 'paying' ? session.url : '',
    start,
    acceptTotal: () => setStep('paying'),
    // asking for the status of an unpaid checkout closes it and frees the reserved stock
    declineTotal: () => {
      setStep(null);
      run(async () => {
        await getStoreCheckout(refurbished, session.checkoutId).catch(() => {});
      });
    },
    finishPage: () => {
      setStep(null);
      check(session.checkoutId);
    },
    checkAgain: () => {
      if (waitingId) check(waitingId);
    },
  };
}
