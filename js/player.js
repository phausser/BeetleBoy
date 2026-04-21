const PLAYER_ACCELERATION = 7.2;
const PLAYER_FRICTION = 9.5;
const PLAYER_MAX_SPEED = 2.6;
const PLAYER_LIMIT = 1;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function moveToward(value, target, maxDelta) {
  if (value < target) {
    return Math.min(value + maxDelta, target);
  }

  if (value > target) {
    return Math.max(value - maxDelta, target);
  }

  return value;
}

export function createPlayer() {
  return {
    x: 0,
    speedX: 0,
    steering: 0,
    width: 92,
    height: 58,
    collisionRadius: 0.13,
  };
}

export function resetPlayer(player) {
  player.x = 0;
  player.speedX = 0;
  player.steering = 0;
}

export function updatePlayer(player, input, deltaTime) {
  const direction = Number(input.right) - Number(input.left);

  if (direction !== 0) {
    player.speedX += direction * PLAYER_ACCELERATION * deltaTime;
  } else {
    player.speedX = moveToward(
      player.speedX,
      0,
      PLAYER_FRICTION * deltaTime,
    );
  }

  player.speedX = clamp(player.speedX, -PLAYER_MAX_SPEED, PLAYER_MAX_SPEED);
  player.x = clamp(
    player.x + player.speedX * deltaTime,
    -PLAYER_LIMIT,
    PLAYER_LIMIT,
  );
  player.steering = moveToward(player.steering, direction, 10 * deltaTime);
}
