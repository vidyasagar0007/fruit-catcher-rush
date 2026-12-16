/**
 * Fruit Catcher Rush - Collision Utilities
 * Math functions for Circle-to-Box and AABB collision detection.
 */

export class CollisionManager {
  /**
   * Check collision between a circle entity (Fruit/Bomb) and box entity (Player Basket)
   * @param {Object} circle {x, y, radius}
   * @param {Object} box {x, y, width, height}
   * @returns {boolean}
   */
  static checkCircleToBox(circle, box) {
    // Find nearest point on box rectangle to circle center
    const nearestX = Math.max(box.x, Math.min(circle.x, box.x + box.width));
    const nearestY = Math.max(box.y, Math.min(circle.y, box.y + box.height));

    // Calculate distance between circle center and nearest point
    const deltaX = circle.x - nearestX;
    const deltaY = circle.y - nearestY;

    // Compare squared distance with squared radius (avoids costly Math.sqrt)
    return deltaX * deltaX + deltaY * deltaY < circle.radius * circle.radius;
  }

  /**
   * Check Axis-Aligned Bounding Box (AABB) intersection
   * @param {Object} rect1 {x, y, width, height}
   * @param {Object} rect2 {x, y, width, height}
   * @returns {boolean}
   */
  static checkAABB(rect1, rect2) {
    return (
      rect1.x < rect2.x + rect2.width &&
      rect1.x + rect1.width > rect2.x &&
      rect1.y < rect2.y + rect2.height &&
      rect1.y + rect1.height > rect2.y
    );
  }
}
