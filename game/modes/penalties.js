export function createShootout() {
  return { turn: 0, kicks: [[], []], score: [0, 0], phase: 'aim', age: 0,
    aim: 0, height: .55, power: 0, keeper: 0, dive: 0, flight: 0, shot: null,
    outcome: '', winner: null, history: [] };
}
