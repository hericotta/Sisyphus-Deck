import { announcements } from '../../../src/lib/server/updates.ts';

/** The announcement that opens in a window for a visitor who has not seen it. */
export const newestAnnouncementId = announcements[0].id;

/** Every announcement, the newest first. */
export const announcementIds = announcements.map(({ id }) => id);

/** Those that ask visitors to write to the owner of the site. */
export const contactIds = announcements.filter(({ contact }) => contact).map(({ id }) => id);
