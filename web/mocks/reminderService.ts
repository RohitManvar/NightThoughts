import { getSetting, setSetting } from './db';

export const isReminderEnabled = async () => (await getSetting('reminder')) === 'true';
export const getReminderTime = async () => (await getSetting('time')) ?? '22:00';
export const setReminderTime = (time: string) => setSetting('time', time);
export const enableReminder = async () => {
  await setSetting('reminder', 'true');
  return true;
};
export const disableReminder = () => setSetting('reminder', 'false');
export const wasOpenedFromReminder = async () => false;
export const onReminderPress = () => () => {};
