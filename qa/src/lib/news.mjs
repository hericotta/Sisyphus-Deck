import { announcements } from '../../../src/lib/server/updates.ts';

/** The announcements the site can show in its pop-up. */
export const announcementIds = announcements.map((entry) => entry.id);
