export class Coin {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 10;
    this.h = 10;
    this.collected = false;
    this.popTime = 0;
  }

  update(dt) {
    if (this.collected && this.popTime < 1) this.popTime += dt;
  }

  collect() {
    this.collected = true;
    this.popTime = 0;
  }
}
