import { getDeviceMode } from './deviceMode.js';

export async function sendInteractive(client, m, text) {
    const device = await getDeviceMode();
    if (device === 'ios') {
        return client.sendMessage(m.chat, { text });
    }
    return client.sendMessage(m.chat, {
        text,
        title: "𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝",
        subtitle: "Q",
        footer: "In-app signup",
        interactiveButtons: [
            {
                name: "inapp_signup",
                buttonParamsJson: JSON.stringify({}),
            },
        ],
    });
}
