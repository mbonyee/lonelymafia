const session = process.env.SESSION_ID || process.env.SESSION || '';
const mycode = process.env.CODE || "254";
const botname = process.env.BOTNAME || '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝';
const OWNER_NUMBER = String(process.env.OWNER_NUMBER || '').replace(/\D/g, '');
const CHANNEL_URL = process.env.CHANNEL_URL || 'https://whatsapp.com/channel/0029VbCWYqLL2ATzi4QP901q';
const CHANNEL_JID = process.env.CHANNEL_JID || '120363408668355773@newsletter';
const OFFICIAL_WEBSITE = process.env.OFFICIAL_WEBSITE || 'https://official.gurutechlab.co.ke';
const REPOSITORY_URL = process.env.REPOSITORY_URL || 'https://github.com/GuruhTech/ULTRA-GURU';
const herokuAppName = process.env.HEROKU_APP_NAME || '';

function getHerokuApiKey() {
    return process.env.HEROKU_API_KEY || '';
}

export { session, mycode, botname, OWNER_NUMBER, CHANNEL_URL, CHANNEL_JID, OFFICIAL_WEBSITE, REPOSITORY_URL, herokuAppName, getHerokuApiKey };
