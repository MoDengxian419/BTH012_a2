/**
 * A hazard placed on a location. Entering the location triggers apply().
 */
export class Hazard {
  constructor ({ name, description = '', damage = 1, kind = 'generic' } = {}) {
    this.name = name
    this.description = description
    this.damage = damage
    this.kind = kind
  }

  /**
   * Apply the hazard to the player. An active ward absorbs the whole hit
   * and is consumed; otherwise the player loses health (never below zero).
   *
   * @param {object} player - The player entering the hazardous location.
   * @returns {{ damageTaken: number, absorbed: boolean, message: string }} The outcome.
   */
  apply (player) {
    if (player.consumeWard()) {
      return {
        damageTaken: 0,
        absorbed: true,
        message: `Your ward absorbs the ${this.name} completely.`
      }
    }

    const damageTaken = player.takeDamage(this.damage)
    return {
      damageTaken,
      absorbed: false,
      message: `The ${this.name} strikes you for ${damageTaken} damage.`
    }
  }
}

/**
 * @returns {Hazard} A thorny bramble dealing 1 damage.
 */
export function createThornBramble () {
  return new Hazard({
    name: 'Thorn Bramble',
    description: 'A twisted bush of barbs that tears at travellers.',
    damage: 1,
    kind: 'bramble'
  })
}

/**
 * @returns {Hazard} A shadow spirit dealing 2 damage.
 */
export function createShadowWisp () {
  return new Hazard({
    name: 'Shadow Wisp',
    description: 'A cold violet spirit that drains the warmth from its victims.',
    damage: 2,
    kind: 'wisp'
  })
}

/**
 * @returns {Hazard} A bubbling mire dealing 1 damage.
 */
export function createMirePool () {
  return new Hazard({
    name: 'Mire Pool',
    description: 'A bubbling bog that pulls at every footstep.',
    damage: 1,
    kind: 'mire'
  })
}
