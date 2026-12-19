import { sendInteractive } from '../../lib/sendInteractive.js';
import axios from 'axios';

async function react(client, m, text) {
  if (!m.reactKey) return;
  await client.sendMessage(m.chat, { react: { text, key: m.reactKey } }).catch(() => {});
}

export default async (context) => {
  const { client, m, text } = context;
  const query = String(text || '').trim();

  if (!query) {
      await react(client, m, '❌');
      return sendInteractive(client, m, "🚫 Please provide a movie name or TV show");
  }

  await react(client, m, '⌛');
  try {
    const fids = await axios.get(`http://www.omdbapi.com/?apikey=742b2d09&t=${encodeURIComponent(query)}&plot=full`);
    if (!fids?.data || fids.data.Response === 'False' || !fids.data.Title) {
      throw new Error(fids?.data?.Error || 'Movie or TV show not found');
    }
    let imdbt = "";

    imdbt += `╭─❏ 「 MOVIE SEARCH 」
`;
    imdbt += "│ 🎬 Title       : " + fids.data.Title + "\n";
    imdbt += "│ 📅 Year        : " + fids.data.Year + "\n";
    imdbt += "│ ⭐ Rated       : " + fids.data.Rated + "\n";
    imdbt += "│ 📆 Released    : " + fids.data.Released + "\n";
    imdbt += "│ ⏳ Runtime     : " + fids.data.Runtime + "\n";
    imdbt += "│ 🌀 Genre       : " + fids.data.Genre + "\n";
    imdbt += "│ 👨‍💼 Director   : " + fids.data.Director + "\n";
    imdbt += "│ ✍️ Writer      : " + fids.data.Writer + "\n";
    imdbt += "│ 👥 Actors      : " + fids.data.Actors + "\n";
    imdbt += "│ 📜 Plot        : " + fids.data.Plot + "\n";
    imdbt += "│ 🌐 Language    : " + fids.data.Language + "\n";
    imdbt += "│ 🌍 Country     : " + fids.data.Country + "\n";
    imdbt += "│ 🏆 Awards      : " + fids.data.Awards + "\n";
    imdbt += "│ 💰 BoxOffice   : " + fids.data.BoxOffice + "\n";
    imdbt += "│ 🏭 Production  : " + fids.data.Production + "\n";
    imdbt += "│ 🌟 imdbRating  : " + fids.data.imdbRating + "\n";
    imdbt += "│ 🗳️ imdbVotes   : " + fids.data.imdbVotes + "\n";
    imdbt += "╰───────────────\n> ";

    await client.sendMessage(
      m.chat,
      {
        image: {
          url: fids.data.Poster },
        caption: imdbt }
    );
    await react(client, m, '✅');
  } catch (e) {
    await react(client, m, '❌');
    await sendInteractive(client, m, "❌ I cannot find that movie\n\n" + (e?.message || e));
  }
};
