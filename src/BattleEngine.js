class BattleEngine {
  constructor(pokemon1, pokemon2) {
    this.pokemon1 = {
      ...pokemon1,
      slot: "pokemon1",
      maxHp: pokemon1.hp * 3,
      currentHp: pokemon1.hp * 3,
    };

    this.pokemon2 = {
      ...pokemon2,
      slot: "pokemon2",
      maxHp: pokemon2.hp * 3,
      currentHp: pokemon2.hp * 3,
    };

    if (this.pokemon1.speed > this.pokemon2.speed) {
      this.currentAttacker = this.pokemon1;
      this.currentDefender = this.pokemon2;
    } else if (this.pokemon1.speed < this.pokemon2.speed) {
      this.currentAttacker = this.pokemon2;
      this.currentDefender = this.pokemon1;
    } else {
      const isPokemon1First = Math.random() < 0.5;
      this.currentAttacker = isPokemon1First ? this.pokemon1 : this.pokemon2;
      this.currentDefender = isPokemon1First ? this.pokemon2 : this.pokemon1;
    }
  }

  calculateDamage() {
    //max(1, attack - floor(defense / 2) + random(0..9))
    const attack = this.currentAttacker.attack;
    const defense = this.currentDefender.defense;
    const randomBonus = Math.floor(Math.random() * 10);
    let damage = Math.max(1, attack - Math.floor(defense / 2) + randomBonus);

    const isCritical = Math.random() < 0.1;
    if (isCritical) {
      damage *= 2;
    }

    return { damage, isCritical };
  }

  nextTurn() {
    const { damage, isCritical } = this.calculateDamage();
    this.currentDefender.currentHp = Math.max(
      0,
      this.currentDefender.currentHp - damage,
    );

    const turnResult = {
      attackerSlot: this.currentAttacker.slot,
      defenderSlot: this.currentDefender.slot,
      damage,
      isCritical,
      attackerHp: this.currentAttacker.currentHp,
      defenderHp: this.currentDefender.currentHp,
      defenderMaxHp: this.currentDefender.maxHp,
    };

    const previousAttacker = this.currentAttacker;
    this.currentAttacker = this.currentDefender;
    this.currentDefender = previousAttacker;

    return turnResult;
  }

  isGameOver() {
    return this.pokemon1.currentHp <= 0 || this.pokemon2.currentHp <= 0;
  }

  getWinner() {
    if (!this.isGameOver()) {
      return null;
    }

    return this.pokemon1.currentHp > 0 ? this.pokemon1 : this.pokemon2;
  }
}

export default BattleEngine;
