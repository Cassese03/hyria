// Dice se il canale Twitch del club è in diretta: l'header lo usa per mostrare la voce LIVE.
// Le credenziali Twitch restano sul server: TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET nelle variabili d'ambiente di Vercel
// (app creata su https://dev.twitch.tv/console/apps). TWITCH_CHANNEL è facoltativo.
const CHANNEL = process.env.TWITCH_CHANNEL || 'hyria_basket';

// il token d'app dura settimane: si riusa finché la funzione resta calda
let appToken = null;
let appTokenExpires = 0;

async function getAppToken(clientId, clientSecret) {
  if (appToken && Date.now() < appTokenExpires) return appToken;
  const r = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' }),
  });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const data = await r.json();
  appToken = data.access_token;
  appTokenExpires = Date.now() + (data.expires_in - 300) * 1000;
  return appToken;
}

async function fetchStream(clientId, token) {
  return fetch(`https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(CHANNEL)}`, {
    headers: { 'Client-Id': clientId, Authorization: `Bearer ${token}` },
  });
}

export default async function handler(req, res) {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return res.status(500).json({ live: false, error: 'Mancano TWITCH_CLIENT_ID o TWITCH_CLIENT_SECRET' });
  }

  try {
    let r = await fetchStream(clientId, await getAppToken(clientId, clientSecret));
    if (r.status === 401) {
      // token revocato o scaduto prima del previsto: se ne prende uno nuovo una volta sola
      appToken = null;
      r = await fetchStream(clientId, await getAppToken(clientId, clientSecret));
    }
    if (!r.ok) throw new Error(`streams ${r.status}`);

    const { data } = await r.json();
    const stream = data && data[0];
    // la CDN di Vercel tiene la risposta 60 s: Twitch riceve al massimo una richiesta al minuto, qualunque sia il traffico
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=60');
    return res.status(200).json({
      live: Boolean(stream && stream.type === 'live'),
      title: stream ? stream.title : null,
    });
  } catch (err) {
    res.setHeader('Cache-Control', 's-maxage=30');
    return res.status(502).json({ live: false, error: String(err && err.message ? err.message : err) });
  }
}
