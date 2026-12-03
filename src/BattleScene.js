import gsap from "gsap";
// import { MotionPathPlugin } from "gsap/MotionPathPlugin";

import {
  Application,
  Assets,
  Container,
  Graphics,
  Sprite,
  Text,
} from "pixi.js";
// gsap.registerPlugin(MotionPathPlugin);
class BattleScene {
  constructor() {
    this.app = null;
    this.battleContainer = new Container();
    this.newBattleBtn = null;
    this.retryBtn = null;
    this.loadingText = null;
    this.pokemon1 = null;
    this.pokemon2 = null;
    this.winnerText = null;
  }

  async init(onNewBattleClick) {
    this.app = new Application();

    await this.app.init({
      // background: "#1099bb",
      background: "#2c3e50",
      resizeTo: window,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    this.newBattleBtn = this.createButton(
      "Нова битка",
      this.app.screen.width / 2 - 100,
      30,
      onNewBattleClick,
    );

    document.body.appendChild(this.app.canvas);
    this.app.stage.addChild(this.newBattleBtn);
    this.app.stage.addChild(this.battleContainer);

    this.app.renderer.on("resize", () => {
      this.layout();
    });
  }

  createPokemonView(pokemonData, texture) {
    const container = new Container();
    container.x = pokemonData.x;
    container.y = pokemonData.y;

    texture.source.scaleMode = "nearest";

    const sprite = new Sprite(texture);
    sprite.anchor.set(pokemonData.anchor);
    sprite.scale.set(pokemonData.isFallbackSprite ? -3 : 3, 3);

    const hudContainer = new Container();
    hudContainer.y = -130;
    const pokemonHPDisplayBar = `${pokemonData.name.toUpperCase()}  (${pokemonData.hp}/${pokemonData.hp})`;

    const nameText = new Text({
      text: pokemonHPDisplayBar,
      style: {
        fontSize: 16,
        fill: "#ffffff",
        fontWeight: "bold",
      },
    });

    nameText.anchor.set(0.5, 1);
    nameText.y = -6;

    const barWidth = 120;
    const barHeight = 12;
    const hpBg = new Graphics();
    hpBg.roundRect(-barWidth / 2, 0, barWidth, barHeight, 4).fill("#222222");

    const hpFill = new Graphics();
    hpFill.roundRect(0, 0, barWidth, barHeight, 4).fill("#2ecc71");
    hpFill.x = -barWidth / 2;

    hudContainer.addChild(nameText, hpBg, hpFill);
    const shadow = new Graphics();
    shadow.ellipse(0, 60, 65, 18).fill({ color: 0x000000, alpha: 0.25 });
    container.addChild(shadow, sprite, hudContainer);

    return {
      container,
      sprite,
      nameText,
      hpFill,
      name: pokemonData.name,
      maxHp: pokemonData.hp,
      barWidth,
      barHeight,
    };
  }

  async renderPokemons(pokemon1, pokemon2) {
    this.clear();
    const { width, height } = this.app.screen;
    const isFallback1 = !pokemon1.backSprite;
    const isFallback2 = !pokemon2.frontSprite;

    const pokemon1Sprite = pokemon1.backSprite || pokemon1.frontSprite;
    const pokemon2Sprite = pokemon2.frontSprite || pokemon2.backSprite;

    const [texture1, texture2] = await Promise.all([
      Assets.load(pokemon1Sprite),
      Assets.load(pokemon2Sprite),
    ]);

    const pokemon1Data = {
      name: pokemon1.name,
      hp: pokemon1.hp * 3,
      anchor: 0.5,
      isFallbackSprite: isFallback1,
      x: width * 0.25,
      y: height * 0.6,
    };
    const pokemon2Data = {
      name: pokemon2.name,
      hp: pokemon2.hp * 3,
      anchor: 0.5,
      isFallbackSprite: isFallback2,
      x: width * 0.75,
      y: height * 0.4,
    };
    this.pokemon1 = this.createPokemonView(pokemon1Data, texture1);
    this.pokemon2 = this.createPokemonView(pokemon2Data, texture2);

    this.battleContainer.addChild(
      this.pokemon1.container,
      this.pokemon2.container,
    );

    await this.animateEntrance();
  }

  createButton(label, x, y, onClick, backgroundColor = "#30a05f") {
    const width = 200;
    const height = 52;
    const button = new Container();
    button.x = x;
    button.y = y;

    const background = new Graphics();
    background.roundRect(0, 0, width, height, 10).fill(backgroundColor);

    const text = new Text({
      text: label,
      style: {
        fontSize: 21,
        fill: "#ffffff",
        fontWeight: "bold",
      },
    });

    text.anchor.set(0.5);
    text.x = width / 2;
    text.y = height / 2;

    button.addChild(background);
    button.addChild(text);

    button.eventMode = "static";
    button.cursor = "pointer";
    button.on("pointerdown", onClick);

    return button;
  }

  async animateEntrance() {
    const { width } = this.app.screen;
    const introTimeline = gsap.timeline();

    introTimeline
      .from(this.pokemon1.container, {
        x: -200,
        alpha: 0,
        duration: 0.6,
        ease: "power2.out",
      })
      .from(
        this.pokemon2.container,
        {
          x: width + 200,
          alpha: 0,
          duration: 0.6,
          ease: "power2.out",
        },
        "<",
      )
      .from([this.pokemon1.hpFill.scale, this.pokemon2.hpFill.scale], {
        x: 0,
        duration: 0.4,
        ease: "power1.out",
      });

    await introTimeline;
  }

  async animateTurn(turnResult) {
    await this.animateAttack(turnResult.attackerSlot);

    if (turnResult.isCritical) {
      await this.animateCriticalHit();
    }

    await this.animateHit(turnResult);
  }

  async animateAttack(attackerSlot) {
    const attacker = this[attackerSlot];
    const defenderSlot = attackerSlot === "pokemon1" ? "pokemon2" : "pokemon1";
    const defender = this[defenderSlot];

    const stopRatio = 0.85;
    const jumpHeight = 120;

    const targetX = (defender.container.x - attacker.container.x) * stopRatio;
    const targetY = (defender.container.y - attacker.container.y) * stopRatio;
    const peakY = Math.min(0, targetY) - jumpHeight;

    const tl = gsap.timeline();

    tl.add("jump")
      .to(attacker.sprite, { x: targetX, duration: 0.4 }, "jump")
      .to(
        attacker.sprite,
        { y: peakY, duration: 0.2, ease: "power2.out" },
        "jump",
      )
      .to(
        attacker.sprite,
        { y: targetY, duration: 0.2, ease: "power2.in" },
        "jump+=0.2",
      )
      .to(attacker.sprite, { x: 0, y: 0, duration: 0.3 });

    await tl;
  }

  async animateHit(turnResult) {
    const { attackerSlot, damage, defenderHp, defenderMaxHp } = turnResult;
    const defenderSlot = attackerSlot === "pokemon1" ? "pokemon2" : "pokemon1";
    const defender = this[defenderSlot];
    const hpRatio = defenderHp / defenderMaxHp;

    const damageText = new Text({
      text: `-${damage} dmg`,
      style: {
        fontSize: 18,
        fill: "#be0606",
        fontWeight: "bold",
      },
    });

    damageText.x = 0;
    damageText.y = -100;
    defender.container.addChild(damageText);

    await gsap.to(defender.sprite, {
      alpha: 0.2,
      duration: 0.08,
      yoyo: true,
      repeat: 3,
    });

    await gsap.to(damageText, {
      alpha: 0.2,
      duration: 0.08,
    });

    let barColor = "#2ecc71"; // green (> 60%)
    if (hpRatio <= 0.3) {
      barColor = "#e74c3c"; // red (<= 30%)
    } else if (hpRatio <= 0.6) {
      barColor = "#f1c40f"; // yellow (30% - 60%)
    }

    defender.hpFill
      .clear()
      .roundRect(0, 0, defender.barWidth, defender.barHeight, 4)
      .fill(barColor);

    defender.nameText.text = `${defender.name.toUpperCase()} (${defenderHp}/${defenderMaxHp})`;

    await gsap.to(defender.hpFill.scale, { x: hpRatio, duration: 0.3 });

    defender.container.removeChild(damageText);
  }

  async animateCriticalHit() {
    this.battleContainer.x = -20;
    await gsap.to(this.battleContainer, {
      x: 20,
      duration: 0.04,
      yoyo: true,
      repeat: 7,
    });

    this.battleContainer.x = 0;
  }

  async showWinner(winner) {
    const { width, height } = this.app.screen;
    const loserSlot = winner.slot === "pokemon1" ? "pokemon2" : "pokemon1";
    const loser = this[loserSlot];

    await gsap.to(loser.container, {
      y: "+=120",
      alpha: 0,
      duration: 0.6,
      ease: "power2.in",
    });

    this.winnerText = new Text({
      text: `${winner.name.toUpperCase()} печели!`,
      style: {
        fontSize: 32,
        fill: "#ffffff",
        fontWeight: "bold",
        stroke: { color: "#000000", width: 4 },
      },
    });

    this.winnerText.anchor.set(0.5);
    this.winnerText.x = width / 2;
    this.winnerText.y = height / 2;

    this.battleContainer.addChild(this.winnerText);

    await gsap.from(this.winnerText.scale, {
      x: 0,
      y: 0,
      duration: 0.4,
      ease: "back.out(1.7)",
    });

    this.setButtonEnabled(true);
  }

  setButtonEnabled(isEnabled) {
    this.newBattleBtn.cursor = isEnabled ? "pointer" : "default";
    this.newBattleBtn.eventMode = isEnabled ? "static" : "none";
    this.newBattleBtn.alpha = isEnabled ? 1 : 0.5;
  }

  showError(message, onRetry) {
    if (this.newBattleBtn) {
      this.newBattleBtn.visible = false;
    }
    this.clear();

    const errorText = new Text({
      text: message,
      style: {
        fontSize: 22,
        fill: "#ffdddd",
        fontWeight: "bold",
      },
    });
    errorText.anchor.set(0.5);
    errorText.x = this.app.screen.width / 2;
    errorText.y = this.app.screen.height / 2 - 40;

    this.retryBtn = this.createButton(
      "Опитай пак",
      this.app.screen.width / 2 - 100,
      this.app.screen.height / 2,
      onRetry,
      "#fd0606",
    );

    this.battleContainer.addChild(errorText, this.retryBtn);
  }

  showLoading() {
    this.setButtonEnabled(false);
    const { width, height } = this.app.screen;
    if (this.newBattleBtn) {
      this.newBattleBtn.visible = true;
    }
    this.clear();
    this.loadingText = new Text({
      text: "Зареждане на битката...",
      style: {
        fontSize: 18,
        fill: "#ffffff",
        fontWeight: "bold",
      },
    });

    this.loadingText.anchor.set(0.5);
    this.loadingText.x = width / 2;
    this.loadingText.y = height / 2;

    this.battleContainer.addChild(this.loadingText);
  }

  layout() {
    const { width, height } = this.app.screen;

    if (this.newBattleBtn) {
      this.newBattleBtn.x = width / 2 - 100;
      this.newBattleBtn.y = 30;
    }

    if (this.loadingText) {
      this.loadingText.x = width / 2;
      this.loadingText.y = height / 2;
    }

    if (this.pokemon1 && this.pokemon2) {
      this.pokemon1.container.x = width * 0.25;
      this.pokemon1.container.y = height * 0.6;

      this.pokemon2.container.x = width * 0.75;
      this.pokemon2.container.y = height * 0.4;
    }

    if (this.winnerText) {
      this.winnerText.x = width / 2;
      this.winnerText.y = height / 2;
    }
  }

  clear() {
    gsap.globalTimeline.clear();

    const removedChildren = this.battleContainer.removeChildren();
    removedChildren.forEach((child) => {
      child.destroy({ children: true });
    });
    this.battleContainer.removeChildren();
    this.retryBtn = null;
    this.loadingText = null;
    this.pokemon1 = null;
    this.pokemon2 = null;
    this.winnerText = null;
  }
}

export default BattleScene;
