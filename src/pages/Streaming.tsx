import React from "react";

const TWITCH_CHANNEL = "hyria_basket";

// Ogni dominio da cui la pagina viene servita va elencato come "parent", altrimenti Twitch blocca l'iframe
const TWITCH_PARENTS = ["hyriabasket.it", "www.hyriabasket.it", "localhost"];

const twitchSrc = `https://player.twitch.tv/?channel=${TWITCH_CHANNEL}&${TWITCH_PARENTS.map((p) => `parent=${p}`).join("&")}`;

/** Pagina pulita: solo il player, a tutto schermo */
const Streaming: React.FC = () => (
  <div className="stream-only">
    <iframe
      src={twitchSrc}
      title="Hyria Basket Nola – Diretta"
      allow="autoplay; fullscreen"
      allowFullScreen
    />
  </div>
);

export default Streaming;
