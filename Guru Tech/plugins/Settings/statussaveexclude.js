import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { normalizeStatusExcludedPeople } from '../../lib/statusAutomation.js';

const fmt = (text) => `╭─❏ 「 STATUS SAVE EXCLUSIONS 」\n│ ${text}\n╰───────────────\n> `;
const normalizeNumber = (value) => String(value ?? '').replace(/\D/g, '');

export default async (context) => {
    await ownerMiddleware(context, async () => {
        const { client, m, args = [], prefix = '.' } = context;
        const settings = await getSettings();
        const exclusions = normalizeStatusExcludedPeople(settings.statussaveexcluded);
        const action = String(args[0] || 'list').toLowerCase().trim();
        const number = normalizeNumber(args[1]);
        const usage = `Usage: ${prefix}statussaveexclude add <number> | remove <number> | list | clear`;

        if (action === 'list') {
            return sendInteractive(client, m, fmt(`Excluded senders: ${exclusions.length ? exclusions.map((item) => `+${item}`).join(', ') : 'none'}\n${usage}`));
        }
        if (action === 'clear') {
            await updateSetting('statussaveexcluded', []);
            return sendInteractive(client, m, fmt('All status-save exclusions were cleared. Anti-Delete Status still captures excluded senders to protect deleted statuses.'));
        }
        if (!['add', 'remove'].includes(action) || number.length < 7 || number.length > 15) {
            return sendInteractive(client, m, fmt(`Provide a valid 7–15 digit phone number.\n${usage}`));
        }
        const next = action === 'add'
            ? [...new Set([...exclusions, number])].slice(0, 500)
            : exclusions.filter((item) => item !== number);
        await updateSetting('statussaveexcluded', next);
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, fmt(action === 'add'
            ? `+${number} is excluded from ordinary status auto-saving. Anti-Delete Status protection is not affected.`
            : `+${number} was removed from the status-save exclusion list.`));
    });
};
