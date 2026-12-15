import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Invoice,
  Kos,
  NotificationItem,
  RegisteredAccount,
  RentalApplication,
  RoomUnit,
} from '../types';
import { reconcileKosWithRooms } from '../utils/formatters';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

function readJsonFile<T>(fileName: string, fallback: T): T {
  const filePath = path.join(DATA_DIR, fileName);
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(fileName: string, data: T): void {
  const filePath = path.join(DATA_DIR, fileName);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export interface KostelleDatabaseState {
  kosList: Kos[];
  roomUnits: RoomUnit[];
  applications: RentalApplication[];
  invoices: Invoice[];
  notifications: NotificationItem[];
  accounts: Record<string, RegisteredAccount>;
}

const initialRooms = readJsonFile<RoomUnit[]>('rooms.json', []);
const initialKos = reconcileKosWithRooms(readJsonFile<Kos[]>('kos.json', []), initialRooms);

const state: KostelleDatabaseState = {
  kosList: initialKos,
  roomUnits: initialRooms,
  applications: readJsonFile<RentalApplication[]>('applications.json', []),
  invoices: readJsonFile<Invoice[]>('invoices.json', []),
  notifications: readJsonFile<NotificationItem[]>('notifications.json', []),
  accounts: readJsonFile<Record<string, RegisteredAccount>>('accounts.json', {}),
};

export function getDbState(): KostelleDatabaseState {
  return state;
}

export function saveKosList(kosList: Kos[]): Kos[] {
  state.kosList = reconcileKosWithRooms(kosList, state.roomUnits);
  writeJsonFile('kos.json', state.kosList);
  return state.kosList;
}

export function saveRoomUnits(roomUnits: RoomUnit[]): { roomUnits: RoomUnit[]; kosList: Kos[] } {
  state.roomUnits = roomUnits;
  state.kosList = reconcileKosWithRooms(state.kosList, roomUnits);
  writeJsonFile('rooms.json', state.roomUnits);
  writeJsonFile('kos.json', state.kosList);
  return { roomUnits: state.roomUnits, kosList: state.kosList };
}

export function saveApplications(applications: RentalApplication[]): RentalApplication[] {
  state.applications = applications;
  writeJsonFile('applications.json', state.applications);
  return state.applications;
}

export function saveInvoices(invoices: Invoice[]): Invoice[] {
  state.invoices = invoices;
  writeJsonFile('invoices.json', state.invoices);
  return state.invoices;
}

export function saveNotifications(notifications: NotificationItem[]): NotificationItem[] {
  state.notifications = notifications;
  writeJsonFile('notifications.json', state.notifications);
  return state.notifications;
}

export function saveAccounts(
  accounts: Record<string, RegisteredAccount>
): Record<string, RegisteredAccount> {
  state.accounts = accounts;
  writeJsonFile('accounts.json', state.accounts);
  return state.accounts;
}
