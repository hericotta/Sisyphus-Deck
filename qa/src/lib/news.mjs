import { announcements } from '../../../src/lib/server/updates.ts';

/** The announcement that opens in a window for a visitor who has not seen it. */
export const newestAnnouncementId = announcements[0].id;

/** Every announcement, the newest first. */
export const announcementIds = announcements.map(({ id }) => id);
