const BASE_POKEMON_API_URL = "https://pokeapi.co/api/v2/pokemon";

const pokemonCache = new Map();

async function fetchPokemonPlayer(id) {
  if (pokemonCache.has(id)) {
    return pokemonCache.get(id);
  }
  const response = await fetch(`${BASE_POKEMON_API_URL}/${id}`);
  if (!response.ok) {
    throw new Error(`Response status: ${response.status}`);
  }
  const result = await response.json();
  const {
    name,
    stats,
    sprites: { front_default, back_default },
  } = result;

  const playerData = {};

  stats.forEach((stat) => {
    if (stat.stat.name === "hp") {
      playerData.hp = stat.base_stat;
    } else if (stat.stat.name === "attack") {
      playerData.attack = stat.base_stat;
    } else if (stat.stat.name === "defense") {
      playerData.defense = stat.base_stat;
    } else if (stat.stat.name === "speed") {
      playerData.speed = stat.base_stat;
    }
  });

  playerData.name = name;
  playerData.frontSprite = front_default;
  playerData.backSprite = back_default;
  pokemonCache.set(id, playerData);
  return playerData;
}

export function fetchAllPlayers() {
  const idPlayer1 = Math.floor(Math.random() * 151) + 1;
  let idPlayer2 = Math.floor(Math.random() * 151) + 1;
  while (idPlayer1 === idPlayer2) {
    idPlayer2 = Math.floor(Math.random() * 151) + 1;
  }

  return Promise.all([
    fetchPokemonPlayer(idPlayer1),
    fetchPokemonPlayer(idPlayer2),
  ]);
}
