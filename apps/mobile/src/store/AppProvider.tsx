import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { DEMO_EMAIL, DEMO_PASSWORD, demoData, demoUser } from '@/data/demo';
import { templates as bundledTemplates } from '@/lib/catalog';
import { COLLECTIONS, computeQuote } from '@/lib/constants';
import { applyTemplate, firstName, isValidEmail, isValidGhanaPhone, isValidGift, makeDeliveryRef, makeId, makeReference, normalizeGhanaPhone } from '@/lib/format';
import { readJson, removeKey, storageKeys, writeJson } from '@/lib/storage';
import { api, uploadMedia } from '@/services/api';
import {
  mapCollections,
  mapMessage,
  mapNotification,
  mapRecipient,
  mapTemplate,
  mapTicket,
  mapTransaction,
  mapUser,
} from '@/services/mappers';
import type {
  AppUserData,
  CollectionMeta,
  CollectionSlug,
  DeliveryStatus,
  Draft,
  Message,
  MessageStatus,
  Notification,
  Preferences,
  Recipient,
  SupportTicket,
  Template,
  Transaction,
  User,
} from '@/types';

const RECIPIENT_TOKEN = "[Recipient's name]";

interface Session {
  userId: string;
  isDemo: boolean;
}

type SessionResponse = {
  user: Parameters<typeof mapUser>[0];
  accessToken: string;
  refreshToken: string;
};

const emptyDraft: Draft = {
  subject: '',
  body: '',
  media: [],
  giftAmountPesewas: 0,
};

const defaultPrefs: Preferences = {
  pushNotifications: true,
  smsReceipts: true,
  emailUpdates: false,
  valueTransparency: true,
  liveApi: false,
};

function emptyUserData(user: User): AppUserData {
  return {
    recipients: [],
    messages: [],
    transactions: [],
    notifications: [
      {
        id: makeId('ntf'),
        title: 'Akwaaba to UbuntuPay',
        body: `Welcome, ${firstName(user.fullName)}. Choose a collection, write something meaningful, and send it with a gift.`,
        type: 'system',
        read: false,
        createdAt: new Date().toISOString(),
      },
    ],
    tickets: [],
  };
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface PaymentInit {
  reference: string;
  simulated: boolean;
  mode: 'simulation' | 'live';
  authorizationUrl?: string;
}

export interface PaymentBundle {
  message: Message;
  transaction: Transaction;
  payment: PaymentInit;
}

interface AppContextValue {
  ready: boolean;
  user: User | null;
  isDemo: boolean;
  onboarded: boolean;
  prefs: Preferences;
  data: AppUserData;
  draft: Draft;
  templates: Template[];
  collections: CollectionMeta[];
  paymentsSimulated: boolean;
  unreadCount: number;
  completeOnboarding: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<User, 'fullName' | 'email' | 'phone' | 'avatarUrl'>>) => Promise<void>;
  updatePreferences: (patch: Partial<Preferences>) => Promise<void>;
  saveRecipient: (recipient: Omit<Recipient, 'id'> & { id?: string }) => Promise<Recipient>;
  deleteRecipient: (id: string) => Promise<void>;
  startDraft: (templateId?: string) => void;
  updateDraft: (patch: Partial<Draft>) => void;
  setDraftRecipient: (recipient: Recipient) => void;
  resetDraft: () => void;
  startDraftFromMessage: (message: Message) => void;
  createPayment: () => Promise<PaymentBundle>;
  resumePayment: (messageId: string) => Promise<PaymentBundle>;
  authorizeSimulatedPayment: (transactionRef: string) => Promise<void>;
  advanceSimulatedDelivery: (messageId: string, to: 'PROCESSING' | 'SENT' | 'DELIVERED' | 'FAILED', note?: string) => Promise<void>;
  failSimulatedPayment: (transactionRef: string, reason: string) => Promise<void>;
  retryDelivery: (messageId: string) => Promise<void>;
  deleteDraftMessage: (messageId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  createTicket: (subject: string, category: string, body: string) => Promise<SupportTicket>;
  replyToTicket: (ticketId: string, body: string) => Promise<void>;
  resetDemoData: () => Promise<void>;
  findRecipientByPhone: (phone: string) => Recipient | undefined;
  refreshMessage: (messageId: string) => Promise<Message | undefined>;
  refreshPayment: (reference: string) => Promise<Transaction | undefined>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [apiMode, setApiMode] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [prefs, setPrefs] = useState<Preferences>(defaultPrefs);
  const [data, setData] = useState<AppUserData>(emptyUserData(demoUser));
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [templates, setTemplates] = useState<Template[]>(bundledTemplates);
  const [collections, setCollections] = useState<CollectionMeta[]>(COLLECTIONS);
  const [paymentsSimulated, setPaymentsSimulated] = useState(true);
  const hydratedRef = useRef(false);
  const dataRef = useRef<AppUserData>(data);
  const userRef = useRef<User | null>(user);
  const templatesRef = useRef<Template[]>(templates);
  const apiModeRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    templatesRef.current = templates;
  }, [templates]);

  useEffect(() => {
    apiModeRef.current = apiMode;
  }, [apiMode]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const hydrateRemote = useCallback(async (): Promise<User> => {
    const [me, recipientList, messageList, transactionList, notificationList, ticketList, templateList, collectionList, health] =
      await Promise.all([
        api.get<Parameters<typeof mapUser>[0]>('/auth/me'),
        api.get<Parameters<typeof mapRecipient>[0][]>('/recipients'),
        api.get<Parameters<typeof mapMessage>[0][]>('/messages', { limit: 100 }),
        api.get<Parameters<typeof mapTransaction>[0][]>('/transactions', { limit: 100 }),
        api.get<Parameters<typeof mapNotification>[0][]>('/notifications'),
        api.get<Parameters<typeof mapTicket>[0][]>('/support/tickets'),
        api.public<Parameters<typeof mapTemplate>[0][]>('/templates'),
        api.public<Parameters<typeof mapCollections>[0]>('/collections'),
        api.public<{ mode: 'simulation' | 'live'; simulatedPaymentsEnabled: boolean }>('/health'),
      ]);

    const nextUser = mapUser(me.data);
    const nextTemplates = templateList.data.map(mapTemplate);
    const collectionByTemplate = Object.fromEntries(
      nextTemplates.map((template) => [template.id, template.collectionSlug]),
    ) as Record<string, CollectionSlug>;

    setTemplates(nextTemplates);
    setCollections(mapCollections(collectionList.data));
    setPaymentsSimulated(health.data.mode === 'simulation');
    setUser(nextUser);
    setIsDemo(false);
    setApiMode(true);
    setData({
      recipients: recipientList.data.map(mapRecipient),
      messages: messageList.data.map((message) => mapMessage(message, { collectionByTemplate })),
      transactions: transactionList.data.map(mapTransaction),
      notifications: notificationList.data.map(mapNotification),
      tickets: ticketList.data.map(mapTicket),
    });
    return nextUser;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [savedOnboarded, savedPrefs, session, savedDraft] = await Promise.all([
        readJson<boolean>(storageKeys.onboarded),
        readJson<Preferences>(storageKeys.preferences),
        readJson<Session>(storageKeys.session),
        readJson<Draft>(storageKeys.draft),
      ]);
      if (savedOnboarded) setOnboarded(true);
      if (savedPrefs) setPrefs({ ...defaultPrefs, ...savedPrefs });
      if (savedDraft) setDraft(savedDraft);

      if (await api.hasSession()) {
        try {
          await hydrateRemote();
          hydratedRef.current = true;
          if (!cancelled) setReady(true);
          return;
        } catch {
          await api.clearSession();
          setApiMode(false);
        }
      }

      if (session?.isDemo) {
        setUser(demoUser);
        setIsDemo(true);
        const stored = await readJson<AppUserData>(storageKeys.userData(demoUser.id));
        if (!cancelled) setData(stored ?? clone(demoData));
      }
      hydratedRef.current = true;
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateRemote]);

  useEffect(() => {
    if (!ready) return;
    void writeJson(storageKeys.preferences, prefs);
  }, [prefs, ready]);

  useEffect(() => {
    if (!ready) return;
    void writeJson(storageKeys.onboarded, onboarded);
  }, [onboarded, ready]);

  useEffect(() => {
    if (!ready) return;
    void writeJson(storageKeys.draft, draft);
  }, [draft, ready]);

  useEffect(() => {
    if (!ready || !user || apiMode) return;
    void writeJson(storageKeys.session, { userId: user.id, isDemo } satisfies Session);
  }, [user, isDemo, ready, apiMode]);

  useEffect(() => {
    if (!ready || !user) return;
    void writeJson(storageKeys.userData(user.id), data);
  }, [data, user, ready]);

  const completeOnboarding = useCallback(async () => {
    setOnboarded(true);
    await writeJson(storageKeys.onboarded, true);
  }, []);

  const loadUser = useCallback(async (nextUser: User, demo: boolean) => {
    setUser(nextUser);
    setIsDemo(demo);
    setApiMode(false);
    setPaymentsSimulated(true);
    const stored = await readJson<AppUserData>(storageKeys.userData(nextUser.id));
    setData(stored ?? (demo ? clone(demoData) : emptyUserData(nextUser)));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) throw new Error('Enter a valid email address.');
      if (!password) throw new Error('Enter your password.');
      if (cleanEmail === DEMO_EMAIL) {
        if (password !== DEMO_PASSWORD) throw new Error('That password does not match the demo account.');
        await loadUser(demoUser, true);
        return;
      }
      const session = await api.post<SessionResponse>('/auth/login', { email: cleanEmail, password });
      await api.saveSession({ accessToken: session.data.accessToken, refreshToken: session.data.refreshToken });
      setDraft(emptyDraft);
      await hydrateRemote();
    },
    [hydrateRemote, loadUser],
  );

  const loginDemo = useCallback(async () => {
    await loadUser(demoUser, true);
  }, [loadUser]);

  const register = useCallback(
    async (input: RegisterInput) => {
      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();
      const phone = normalizeGhanaPhone(input.phone);
      if (fullName.split(/\s+/).length < 2) throw new Error('Please enter your first and last name.');
      if (!isValidEmail(email)) throw new Error('Enter a valid email address.');
      if (!isValidGhanaPhone(phone)) throw new Error('Enter a valid Ghana mobile number.');
      if (input.password.length < 8) throw new Error('Use at least 8 characters for your password.');
      const session = await api.post<SessionResponse>('/auth/register', {
        fullName,
        email,
        phone,
        password: input.password,
      });
      await api.saveSession({ accessToken: session.data.accessToken, refreshToken: session.data.refreshToken });
      setDraft(emptyDraft);
      await hydrateRemote();
    },
    [hydrateRemote],
  );

  const logout = useCallback(async () => {
    const wasApi = apiModeRef.current;
    setUser(null);
    setIsDemo(false);
    setApiMode(false);
    setDraft(emptyDraft);
    setData(emptyUserData(demoUser));
    await removeKey(storageKeys.session);
    if (wasApi) await api.endSession();
  }, []);

  const updateProfile = useCallback<AppContextValue['updateProfile']>(async (patch) => {
    if (!userRef.current) return;
    if (apiModeRef.current) {
      const updated = await api.patch<Parameters<typeof mapUser>[0]>('/auth/me', patch);
      setUser(mapUser(updated.data));
      return;
    }
    setUser({ ...userRef.current, ...patch });
  }, []);

  const updatePreferences = useCallback(async (patch: Partial<Preferences>) => {
    setPrefs((current) => ({ ...current, ...patch }));
  }, []);

  const saveRecipient = useCallback<AppContextValue['saveRecipient']>(async (input) => {
    const phone = normalizeGhanaPhone(input.phone);
    if (apiModeRef.current) {
      const saved = await api.post<Parameters<typeof mapRecipient>[0]>('/recipients', {
        fullName: input.fullName.trim(),
        phone,
        network: input.network,
        ...(input.email ? { email: input.email.trim() } : {}),
        ...(input.relationship ? { relationship: input.relationship } : {}),
      });
      const recipient = mapRecipient(saved.data);
      setData((current) => {
        const exists = current.recipients.some((item) => item.id === recipient.id);
        return {
          ...current,
          recipients: exists
            ? current.recipients.map((item) => (item.id === recipient.id ? recipient : item))
            : [recipient, ...current.recipients],
        };
      });
      return recipient;
    }
    const existing = dataRef.current.recipients.find((item) => item.phone === phone);
    const recipient: Recipient = {
      ...input,
      id: existing?.id ?? input.id ?? makeId('rec'),
      phone,
      fullName: input.fullName.trim(),
      email: input.email?.trim() || undefined,
    };
    setData((current) => ({
      ...current,
      recipients: existing
        ? current.recipients.map((item) => (item.id === existing.id ? recipient : item))
        : [recipient, ...current.recipients],
    }));
    return recipient;
  }, []);

  const deleteRecipient = useCallback(async (id: string) => {
    if (apiModeRef.current) await api.del(`/recipients/${id}`);
    setData((current) => ({ ...current, recipients: current.recipients.filter((item) => item.id !== id) }));
  }, []);

  const findRecipientByPhone = useCallback(
    (phone: string) => dataRef.current.recipients.find((item) => item.phone === normalizeGhanaPhone(phone)),
    [],
  );

  const startDraft = useCallback(
    (templateId?: string) => {
      const activeUser = userRef.current;
      if (!templateId) {
        setDraft({ ...emptyDraft });
        return;
      }
      const template = templatesRef.current.find((item) => item.id === templateId);
      if (!template) {
        setDraft({ ...emptyDraft });
        return;
      }
      const sender = activeUser ? firstName(activeUser.fullName) : '';
      setDraft({
        templateId: template.id,
        collectionSlug: template.collectionSlug,
        subject: template.title,
        body: applyTemplate(template.body, { name: RECIPIENT_TOKEN, sender }),
        media: [],
        giftAmountPesewas: 0,
      });
    },
    [],
  );

  const updateDraft = useCallback((patch: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  const setDraftRecipient = useCallback((recipient: Recipient) => {
    setDraft((current) => ({
      ...current,
      recipient,
      body: current.body.replaceAll(RECIPIENT_TOKEN, firstName(recipient.fullName)),
    }));
  }, []);

  const resetDraft = useCallback(() => setDraft({ ...emptyDraft }), []);

  const startDraftFromMessage = useCallback((message: Message) => {
    setDraft({
      templateId: message.templateId,
      collectionSlug: message.collectionSlug,
      subject: message.subject,
      body: message.body,
      recipient: message.recipient,
      media: message.media,
      giftAmountPesewas: message.giftAmountPesewas,
    });
  }, []);

  const addNotification = useCallback((notification: Notification) => {
    setData((current) => ({ ...current, notifications: [notification, ...current.notifications] }));
  }, []);

  const createPayment = useCallback(async (): Promise<PaymentBundle> => {
    const activeUser = userRef.current;
    if (!activeUser) throw new Error('Please sign in to send a message.');
    const activeDraft = draft;
    if (!activeDraft.recipient) throw new Error('Choose who will receive this message.');
    if (!activeDraft.body.trim()) throw new Error('Write a message before continuing.');
    if (!activeDraft.subject.trim()) throw new Error('Add a subject for your message.');
    if (!isValidGift(activeDraft.giftAmountPesewas)) throw new Error('Choose a gift between GHS 10 and GHS 1,000.');

    if (apiModeRef.current) {
      const recipient = activeDraft.recipient;
      const media: Record<string, unknown>[] = [];
      for (const item of activeDraft.media) {
        if (/^https?:/i.test(item.uri)) {
          media.push({ url: item.uri, type: item.type, width: item.width, height: item.height });
        } else {
          const uploaded = await uploadMedia({ uri: item.uri, type: item.type, fileName: item.fileName });
          media.push({
            url: uploaded.path,
            type: item.type,
            width: item.width,
            height: item.height,
            ...(item.durationMs ? { durationSeconds: item.durationMs / 1000 } : {}),
          });
        }
      }

      const finalBody = applyTemplate(activeDraft.body, {
        name: firstName(recipient.fullName),
        sender: firstName(activeUser.fullName),
      });

      const created = await api.post<Parameters<typeof mapMessage>[0]>('/messages', {
        ...(activeDraft.templateId ? { templateId: activeDraft.templateId } : {}),
        subject: activeDraft.subject.trim(),
        body: finalBody,
        recipient: {
          fullName: recipient.fullName,
          phone: recipient.phone,
          network: recipient.network,
          ...(recipient.email ? { email: recipient.email } : {}),
        },
        giftAmountPesewas: activeDraft.giftAmountPesewas,
        ...(media.length ? { media } : {}),
      });

      const initialized = await api.post<{
        payment: { reference: string; authorizationUrl: string | null; simulated: boolean; mode: 'simulation' | 'live' };
        message: { id: string; reference: string };
      }>('/payments/initialize', {
        messageId: created.data.id,
        amountPesewas: activeDraft.giftAmountPesewas,
        network: recipient.network,
        phone: recipient.phone,
        ...(recipient.email ? { email: recipient.email } : {}),
      });

      const reference = initialized.data.payment.reference;
      const details = await api.get<{
        payment: Parameters<typeof mapTransaction>[0];
        message: Parameters<typeof mapMessage>[0];
      }>(`/payments/${reference}`);

      const collectionSlug = activeDraft.collectionSlug ?? 'gold';
      const transaction = mapTransaction(details.data.payment);
      const message = mapMessage(details.data.message, { collectionSlug });

      setData((current) => ({
        ...current,
        messages: [message, ...current.messages.filter((item) => item.id !== message.id)],
        transactions: [transaction, ...current.transactions.filter((item) => item.id !== transaction.id)],
      }));
      setDraft({ ...emptyDraft });
      return {
        message,
        transaction,
        payment: {
          reference,
          simulated: initialized.data.payment.simulated,
          mode: initialized.data.payment.mode,
          authorizationUrl: initialized.data.payment.authorizationUrl ?? undefined,
        },
      };
    }

    const quote = computeQuote(activeDraft.giftAmountPesewas);
    const messageId = makeId('msg');
    const now = new Date().toISOString();
    const messageRef = makeReference('UBP-MSG');
    const txRef = makeReference('UBP-PAY');
    const finalBody = applyTemplate(activeDraft.body, {
      name: firstName(activeDraft.recipient.fullName),
      sender: firstName(activeUser.fullName),
    });

    const message: Message = {
      id: messageId,
      reference: messageRef,
      recipient: activeDraft.recipient,
      templateId: activeDraft.templateId,
      collectionSlug: activeDraft.collectionSlug ?? 'gold',
      subject: activeDraft.subject.trim(),
      body: finalBody,
      media: activeDraft.media,
      giftAmountPesewas: quote.giftAmountPesewas,
      status: 'AWAITING_PAYMENT',
      deliveryStatus: 'PENDING',
      isSimulated: true,
      createdAt: now,
      transactionRef: txRef,
      events: [
        {
          id: makeId('evt'),
          status: 'PENDING',
          note: 'Message saved. Waiting for payment confirmation.',
          source: 'system',
          createdAt: now,
        },
      ],
    };

    const transaction: Transaction = {
      id: makeId('txn'),
      reference: txRef,
      messageId,
      grossAmountPesewas: quote.totalChargedPesewas,
      giftAmountPesewas: quote.giftAmountPesewas,
      commissionPesewas: quote.commissionPesewas,
      processingFeePesewas: quote.processingFeePesewas,
      netAmountPesewas: quote.netAmountPesewas,
      currency: 'GHS',
      status: 'INITIALIZED',
      channel: activeDraft.recipient.network,
      isSimulated: true,
      createdAt: now,
    };

    setData((current) => ({
      ...current,
      messages: [message, ...current.messages],
      transactions: [transaction, ...current.transactions],
    }));
    setDraft({ ...emptyDraft });
    return {
      message,
      transaction,
      payment: { reference: txRef, simulated: true, mode: 'simulation' },
    };
  }, [draft]);

  const resumePayment = useCallback(async (messageId: string): Promise<PaymentBundle> => {
    const message = dataRef.current.messages.find((item) => item.id === messageId);
    if (!message) throw new Error('That message could not be found.');
    if (!apiModeRef.current) {
      const transaction = dataRef.current.transactions.find((item) => item.messageId === messageId);
      if (!transaction) throw new Error('There is no payment attempt for this message yet.');
      return { message, transaction, payment: { reference: transaction.reference, simulated: true, mode: 'simulation' } };
    }

    const initialized = await api.post<{
      payment: { reference: string; authorizationUrl: string | null; simulated: boolean; mode: 'simulation' | 'live' };
    }>('/payments/initialize', {
      messageId,
      amountPesewas: message.giftAmountPesewas,
      network: message.recipient.network,
      phone: message.recipient.phone,
      ...(message.recipient.email ? { email: message.recipient.email } : {}),
    });

    const reference = initialized.data.payment.reference;
    const details = await api.get<{
      payment: Parameters<typeof mapTransaction>[0];
      message: Parameters<typeof mapMessage>[0];
    }>(`/payments/${reference}`);

    const transaction = mapTransaction(details.data.payment);
    const mapped = mapMessage(details.data.message, { collectionSlug: message.collectionSlug });
    setData((current) => ({
      ...current,
      messages: current.messages.map((item) => (item.id === mapped.id ? mapped : item)),
      transactions: [transaction, ...current.transactions.filter((item) => item.id !== transaction.id)],
    }));

    return {
      message: mapped,
      transaction,
      payment: {
        reference,
        simulated: initialized.data.payment.simulated,
        mode: initialized.data.payment.mode,
        authorizationUrl: initialized.data.payment.authorizationUrl ?? undefined,
      },
    };
  }, []);

  const pushEvent = useCallback((messageId: string, status: DeliveryStatus, note: string, source: Message['events'][number]['source'] = 'simulation') => {
    setData((current) => ({
      ...current,
      messages: current.messages.map((message) =>
        message.id === messageId
          ? {
              ...message,
              events: [
                ...message.events,
                { id: makeId('evt'), status, note, source, createdAt: new Date().toISOString() },
              ],
            }
          : message,
      ),
    }));
  }, []);

  const mergeServerPayment = useCallback(
    (
      payment: Parameters<typeof mapTransaction>[0],
      message: Parameters<typeof mapMessage>[0],
      collectionSlug?: CollectionSlug,
    ) => {
      const mappedMessage = mapMessage(message, { collectionSlug });
      const mappedTransaction = mapTransaction(payment);
      setData((current) => ({
        ...current,
        messages: [mappedMessage, ...current.messages.filter((item) => item.id !== mappedMessage.id)],
        transactions: [
          mappedTransaction,
          ...current.transactions.filter((item) => item.id !== mappedTransaction.id),
        ],
      }));
      return { message: mappedMessage, transaction: mappedTransaction };
    },
    [],
  );

  const refreshMessage = useCallback(async (messageId: string): Promise<Message | undefined> => {
    if (!apiModeRef.current) return dataRef.current.messages.find((item) => item.id === messageId);
    const detail = await api.get<Parameters<typeof mapMessage>[0]>(`/messages/${messageId}`);
    const mapped = mapMessage(detail.data);
    setData((current) => ({
      ...current,
      messages: current.messages.map((item) => (item.id === mapped.id ? mapped : item)),
    }));
    return mapped;
  }, []);

  const refreshPayment = useCallback(
    async (reference: string): Promise<Transaction | undefined> => {
      if (!apiModeRef.current) return dataRef.current.transactions.find((item) => item.reference === reference);
      const detail = await api.get<{
        payment: Parameters<typeof mapTransaction>[0];
        message: Parameters<typeof mapMessage>[0];
      }>(`/payments/${reference}`);
      const known = dataRef.current.messages.find((item) => item.transactionRef === reference);
      mergeServerPayment(detail.data.payment, detail.data.message, known?.collectionSlug);
      return mapTransaction(detail.data.payment);
    },
    [mergeServerPayment],
  );

  const authorizeSimulatedPayment = useCallback(
    async (transactionRef: string) => {
      const known = dataRef.current.messages.find((item) => item.transactionRef === transactionRef);
      if (apiModeRef.current) {
        const result = await api.post<{
          payment: Parameters<typeof mapTransaction>[0];
          message: Parameters<typeof mapMessage>[0];
        }>(`/payments/${transactionRef}/simulate`, { outcome: 'success' });
        mergeServerPayment(result.data.payment, result.data.message, known?.collectionSlug);
        return;
      }
      const transaction = dataRef.current.transactions.find((tx) => tx.reference === transactionRef);
      if (!transaction) throw new Error('Payment reference not found.');
      if (transaction.status === 'SUCCESS') return;
      const now = new Date().toISOString();
      const deliveryRef = makeDeliveryRef();
      setData((current) => ({
        ...current,
        transactions: current.transactions.map((tx) =>
          tx.reference === transactionRef ? { ...tx, status: 'SUCCESS' as const, paidAt: now } : tx,
        ),
        messages: current.messages.map((message) =>
          message.id === transaction.messageId
            ? {
                ...message,
                status: 'PAYMENT_CONFIRMED' as const,
                deliveryStatus: 'PAYMENT_CONFIRMED' as const,
                paidAt: now,
                deliveryReference: message.deliveryReference ?? deliveryRef,
              }
            : message,
        ),
      }));
      pushEvent(transaction.messageId, 'PAYMENT_CONFIRMED', 'Payment verified by UbuntuPay (simulated).');
      addNotification({
        id: makeId('ntf'),
        title: 'Payment confirmed',
        body: `Your simulated payment of GHS ${(transaction.grossAmountPesewas / 100).toFixed(2)} is confirmed. We are preparing the message.`,
        type: 'payment',
        read: false,
        createdAt: now,
        messageId: transaction.messageId,
      });
    },
    [addNotification, pushEvent, mergeServerPayment],
  );

  const failSimulatedPayment = useCallback(
    async (transactionRef: string, reason: string) => {
      if (apiModeRef.current) {
        const known = dataRef.current.messages.find((item) => item.transactionRef === transactionRef);
        const result = await api.post<{
          payment: Parameters<typeof mapTransaction>[0];
          message: Parameters<typeof mapMessage>[0];
        }>(`/payments/${transactionRef}/simulate`, { outcome: 'failure', reason });
        mergeServerPayment(result.data.payment, result.data.message, known?.collectionSlug);
        return;
      }
      const transaction = dataRef.current.transactions.find((tx) => tx.reference === transactionRef);
      if (!transaction) return;
      const failedAt = new Date().toISOString();
      setData((current) => ({
        ...current,
        transactions: current.transactions.map((tx) =>
          tx.reference === transactionRef ? { ...tx, status: 'FAILED' as const, failureReason: reason } : tx,
        ),
        messages: current.messages.map((message) =>
          message.id === transaction.messageId
            ? {
                ...message,
                status: 'FAILED' as const,
                deliveryStatus: 'FAILED' as const,
                failureReason: 'The mobile money payment was declined. No message was sent and no fee was charged.',
              }
            : message,
        ),
      }));
      pushEvent(transaction.messageId, 'FAILED', reason);
      addNotification({
        id: makeId('ntf'),
        title: 'Payment not completed',
        body: 'Your simulated mobile money payment was declined. No fee was charged and no message was sent.',
        type: 'payment',
        read: false,
        createdAt: failedAt,
        messageId: transaction.messageId,
      });
    },
    [addNotification, pushEvent, mergeServerPayment],
  );

  const advanceSimulatedDelivery = useCallback(
    async (messageId: string, to: 'PROCESSING' | 'SENT' | 'DELIVERED' | 'FAILED', note?: string) => {
      if (apiModeRef.current) {
        const message = dataRef.current.messages.find((item) => item.id === messageId);
        const reference = message?.transactionRef;
        if (to === 'DELIVERED' && reference) {
          const result = await api.post<{
            payment: Parameters<typeof mapTransaction>[0];
            message: Parameters<typeof mapMessage>[0];
          }>(`/payments/${reference}/simulate`, { outcome: 'success', deliveryStatus: 'DELIVERED' });
          mergeServerPayment(result.data.payment, result.data.message, message?.collectionSlug);
        } else {
          await refreshMessage(messageId);
        }
        return;
      }
      const now = new Date().toISOString();
      const deliveryStatus = to as DeliveryStatus;
      const messageStatus = to as MessageStatus;
      setData((current) => ({
        ...current,
        messages: current.messages.map((message) =>
          message.id === messageId
            ? {
                ...message,
                status: messageStatus,
                deliveryStatus,
                sentAt: to === 'SENT' && !message.sentAt ? now : message.sentAt,
                deliveredAt: to === 'DELIVERED' ? now : message.deliveredAt,
                failureReason: to === 'FAILED' ? note ?? 'Delivery failed.' : message.failureReason,
              }
            : message,
        ),
      }));
      const defaultNotes: Record<string, string> = {
        PROCESSING: 'Message page prepared and SMS notification queued.',
        SENT: 'SMS notification accepted by the delivery provider (simulated).',
        DELIVERED: 'Simulated delivery receipt received from the SMS provider.',
        FAILED: 'Delivery failed.',
      };
      pushEvent(messageId, deliveryStatus, note ?? defaultNotes[to]);
      const message = dataRef.current.messages.find((item) => item.id === messageId);
      if (to === 'DELIVERED' && message) {
        addNotification({
          id: makeId('ntf'),
          title: 'Message delivered',
          body: `${message.recipient.fullName} received your message and gift (simulated delivery).`,
          type: 'delivery',
          read: false,
          createdAt: now,
          messageId,
        });
      }
    },
    [addNotification, pushEvent, mergeServerPayment, refreshMessage],
  );

  const retryDelivery = useCallback(
    async (messageId: string) => {
      if (apiModeRef.current) {
        await api.post(`/messages/${messageId}/retry-delivery`);
        await refreshMessage(messageId);
        return;
      }
      setData((current) => ({
        ...current,
        messages: current.messages.map((message) =>
          message.id === messageId
            ? { ...message, status: 'PROCESSING' as const, deliveryStatus: 'PROCESSING' as const, failureReason: undefined }
            : message,
        ),
      }));
      pushEvent(messageId, 'PROCESSING', 'Delivery retry requested.');
    },
    [pushEvent, refreshMessage],
  );

  const deleteDraftMessage = useCallback(async (messageId: string) => {
    if (apiModeRef.current) await api.del(`/messages/${messageId}`);
    setData((current) => ({ ...current, messages: current.messages.filter((message) => message.id !== messageId) }));
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    if (apiModeRef.current) await api.post(`/notifications/${id}/read`);
    setData((current) => ({
      ...current,
      notifications: current.notifications.map((notification) =>
        notification.id === id ? { ...notification, read: true } : notification,
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (apiModeRef.current) await api.post('/notifications/read-all');
    setData((current) => ({
      ...current,
      notifications: current.notifications.map((notification) => ({ ...notification, read: true })),
    }));
  }, []);

  const createTicket = useCallback<AppContextValue['createTicket']>(
    async (subject, category, body) => {
      const activeUser = userRef.current;
      if (!activeUser) throw new Error('Please sign in first.');
      if (apiModeRef.current) {
        const created = await api.post<Parameters<typeof mapTicket>[0]>('/support/tickets', {
          subject: subject.trim(),
          category,
          message: body.trim(),
        });
        const ticket = mapTicket(created.data);
        setData((current) => ({ ...current, tickets: [ticket, ...current.tickets] }));
        return ticket;
      }
      const ticket: SupportTicket = {
        id: makeId('tkt'),
        reference: makeReference('UBP-TIX'),
        subject: subject.trim(),
        category,
        status: 'OPEN',
        priority: 'NORMAL',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        replies: [
          {
            id: makeId('rep'),
            author: 'user',
            authorName: activeUser.fullName,
            body: body.trim(),
            createdAt: new Date().toISOString(),
          },
        ],
      };
      setData((current) => ({ ...current, tickets: [ticket, ...current.tickets] }));
      setTimeout(() => {
        setData((current) => ({
          ...current,
          tickets: current.tickets.map((item) =>
            item.id === ticket.id
              ? {
                  ...item,
                  status: 'PENDING',
                  updatedAt: new Date().toISOString(),
                  replies: [
                    ...item.replies,
                    {
                      id: makeId('rep'),
                      author: 'support',
                      authorName: 'Adwoa · UbuntuPay Support',
                      body: 'Medaase for reaching out. Our team has received your message and will reply within one business day. Reference: ' + ticket.reference,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : item,
          ),
        }));
      }, 1200);
      return ticket;
    },
    [],
  );

  const replyToTicket = useCallback(async (ticketId: string, body: string) => {
    const activeUser = userRef.current;
    if (!activeUser) return;
    if (apiModeRef.current) {
      const updated = await api.post<Parameters<typeof mapTicket>[0]>(`/support/tickets/${ticketId}/messages`, {
        body: body.trim(),
      });
      const ticket = mapTicket(updated.data);
      setData((current) => ({
        ...current,
        tickets: current.tickets.map((item) => (item.id === ticket.id ? ticket : item)),
      }));
      return;
    }
    setData((current) => ({
      ...current,
      tickets: current.tickets.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              updatedAt: new Date().toISOString(),
              replies: [
                ...ticket.replies,
                {
                  id: makeId('rep'),
                  author: 'user',
                  authorName: activeUser.fullName,
                  body: body.trim(),
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : ticket,
      ),
    }));
  }, []);

  const resetDemoData = useCallback(async () => {
    if (!userRef.current) return;
    if (apiModeRef.current) {
      await hydrateRemote();
      return;
    }
    const next = isDemo ? clone(demoData) : emptyUserData(userRef.current);
    setData(next);
    await writeJson(storageKeys.userData(userRef.current.id), next);
  }, [hydrateRemote, isDemo]);

  const unreadCount = useMemo(() => data.notifications.filter((item) => !item.read).length, [data.notifications]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      user,
      isDemo,
      onboarded,
      prefs,
      data,
      draft,
      templates,
      collections,
      paymentsSimulated,
      unreadCount,
      completeOnboarding,
      login,
      loginDemo,
      register,
      logout,
      updateProfile,
      updatePreferences,
      saveRecipient,
      deleteRecipient,
      startDraft,
      updateDraft,
      setDraftRecipient,
      resetDraft,
      startDraftFromMessage,
      createPayment,
      resumePayment,
      authorizeSimulatedPayment,
      advanceSimulatedDelivery,
      failSimulatedPayment,
      retryDelivery,
      deleteDraftMessage,
      markNotificationRead,
      markAllNotificationsRead,
      createTicket,
      replyToTicket,
      resetDemoData,
      findRecipientByPhone,
      refreshMessage,
      refreshPayment,
    }),
    [
      ready,
      user,
      isDemo,
      onboarded,
      prefs,
      data,
      draft,
      templates,
      collections,
      paymentsSimulated,
      unreadCount,
      completeOnboarding,
      login,
      loginDemo,
      register,
      logout,
      updateProfile,
      updatePreferences,
      saveRecipient,
      deleteRecipient,
      startDraft,
      updateDraft,
      setDraftRecipient,
      resetDraft,
      startDraftFromMessage,
      createPayment,
      resumePayment,
      authorizeSimulatedPayment,
      advanceSimulatedDelivery,
      failSimulatedPayment,
      retryDelivery,
      deleteDraftMessage,
      markNotificationRead,
      markAllNotificationsRead,
      createTicket,
      replyToTicket,
      resetDemoData,
      findRecipientByPhone,
      refreshMessage,
      refreshPayment,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
