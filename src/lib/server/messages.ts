// The server renders every language, so it keeps all UI catalogues and the Japanese readings in memory.
import readings from '../../../data/localization/ja/readings.json';
import searchReadings from '../../../data/localization/ja/search-readings.json';
import { registerMessages } from '#lib/i18n';
import { registerReadings, registerSearchReadings } from '#lib/ruby';
import vi from '#lib/messages/vi';
import en from '#lib/messages/en';
import ja from '#lib/messages/ja';
import ru from '#lib/messages/ru';
import zh from '#lib/messages/zh';

registerMessages('vi', vi);
registerMessages('en', en);
registerMessages('ja', ja);
registerMessages('ru', ru);
registerMessages('zh', zh);
registerReadings(readings.readings);
registerSearchReadings(searchReadings.readings);
