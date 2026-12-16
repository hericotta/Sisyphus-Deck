// The server renders every language, so it keeps all UI catalogues in memory.
import { registerMessages } from '#lib/i18n';
import vi from '#lib/messages/vi';
import en from '#lib/messages/en';
import zh from '#lib/messages/zh';

registerMessages('vi', vi);
registerMessages('en', en);
registerMessages('zh', zh);
