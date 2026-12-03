import { fetchAllPlayers } from "./api";
import BattleScene from "./BattleScene";
import "./style.css";
import BattleEngine from "./BattleEngine";

const scene = new BattleScene();

async function handleNewBattle() {
  try {
    scene.clear();
    scene.showLoading();
    const [pokemon1, pokemon2] = await fetchAllPlayers();
    await scene.renderPokemons(pokemon1, pokemon2);

    const engine = new BattleEngine(pokemon1, pokemon2);

    while (!engine.isGameOver()) {
      const turnResult = engine.nextTurn();
      await scene.animateTurn(turnResult);
    }

    const winner = engine.getWinner();
    await scene.showWinner(winner);
  } catch (error) {
    scene.showError("Грешка при връзка със сървъра!", handleNewBattle);
  }
}

await scene.init(handleNewBattle);
